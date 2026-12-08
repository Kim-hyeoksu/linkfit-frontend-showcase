// linkfit-web/src/shared/utils/webview-bridge.ts

/**
 * @name WebViewBridge
 * @description React Native WebView와 Next.js 간의 타입 안전한 양방향 통신(Request-Response with Timeout)
 * 및 네이티브 푸시 이벤트 구독(Event Stream)을 제공하는 하이브리드 브릿지 코어 엔진입니다.
 */

declare global {
  interface Window {
    ReactNativeWebView?: {
      postMessage: (message: string) => void;
    };
    onReceiveImagePickerResult?: (
      base64Data: string,
      fileName?: string,
      mimeType?: string,
    ) => void;
  }
}

export type MobilePlatform = "ios" | "android" | "web";

/**
 * 현재 클라이언트의 모바일 플랫폼(iOS, Android, Web)을 판별합니다.
 */
export const getMobilePlatform = (): MobilePlatform => {
  if (typeof window === "undefined") return "web";
  const userAgent =
    navigator.userAgent || navigator.vendor || (window as any).opera || "";

  if (/android/i.test(userAgent)) {
    return "android";
  }
  if (/iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream) {
    return "ios";
  }
  return "web";
};

// ============================================================================
// 1. 브릿지 프로토콜 타입 계약 (Type Contract)
// ============================================================================

export interface LiveActivityStartParams {
  exerciseName: string;
  totalSets: number;
  currentSet: number;
  currentReps: number;
  currentWeight: number;
  totalTime: number;
  planTotalSets: number;
  planCompletedSets: number;
}

export interface LiveActivityUpdateParams {
  exerciseName: string;
  totalSets: number;
  currentSet: number;
  currentReps: number;
  currentWeight: number;
  restEndTime: number; // timestamp (ms)
  isResting: boolean;
  totalTime: number;
  planTotalSets: number;
  planCompletedSets: number;
}

/**
 * 웹 ➔ 앱 전송 프로토콜 (양방향 Request-Response 및 단방향 Command)
 */
export interface BridgeProtocol {
  // [양방향 Request ➔ Response]
  PICK_IMAGE: {
    request: void;
    response: { uri: string; fileName?: string; fileBlob?: Blob };
  };

  // [단방향 Command: Web ➔ Native]
  MODAL_STATE: {
    request: { isOpen: boolean };
    response: void;
  };
  LIVE_ACTIVITY_START: {
    request: { data: LiveActivityStartParams };
    response: void;
  };
  LIVE_ACTIVITY_UPDATE: {
    request: { data: Partial<LiveActivityUpdateParams> };
    response: void;
  };
  LIVE_ACTIVITY_END: {
    request: void;
    response: void;
  };
  ANDROID_FOREGROUND_SERVICE_START: {
    request: { data: LiveActivityStartParams };
    response: void;
  };
  ANDROID_FOREGROUND_SERVICE_UPDATE: {
    request: { data: Partial<LiveActivityUpdateParams> };
    response: void;
  };
  ANDROID_FOREGROUND_SERVICE_END: {
    request: void;
    response: void;
  };
  NOTIFICATION_SCHEDULE: {
    request: { seconds: number; title: string; body: string };
    response: void;
  };
  NOTIFICATION_CANCEL: {
    request: void;
    response: void;
  };
  ANDROID_VIBRATE: {
    request: { pattern: number[] };
    response: void;
  };
  NAVIGATE_TO_DIET_SEARCH: {
    request: { mealType?: string };
    response: void;
  };
  DRAG_START: {
    request: void;
    response: void;
  };
  DRAG_END: {
    request: void;
    response: void;
  };
  SCROLL_POSITION: {
    request: { isAtTop: boolean };
    response: void;
  };
}

/**
 * 앱 ➔ 웹 푸시 이벤트 프로토콜 (Event Stream)
 */
export interface NativeEventProtocol {
  MATCHING_REQUEST_MODAL: { url: string };
  FCM_TOKEN: { token: string; deviceType?: string };
  FCM_TOKEN_RECEIVED: { token: string; deviceType: string };
  NOTIFICATION_CLICK: { link?: string; deepLink?: string; url?: string };
  NAVIGATE: { link?: string; deepLink?: string; url?: string };
  "image-selected": { uri: string };
  "widget-action": { action: string };
  MODAL_STATE: { isOpen: boolean };
}

interface PendingRequest {
  resolve: (value: any) => void;
  reject: (reason?: any) => void;
  timer: ReturnType<typeof setTimeout>;
  type: string;
}

// ============================================================================
// 2. Type-Safe WebViewBridge 코어 클래스
// ============================================================================

export class WebViewBridge {
  private pendingRequests = new Map<string, PendingRequest>();
  private eventListeners = new Map<string, Set<(payload: any) => void>>();
  private isInitialized = false;

  constructor() {
    this.initListeners();
  }

  /**
   * 윈도우 및 도큐먼트 메시지 리스너 초기화
   */
  private initListeners() {
    if (typeof window === "undefined" || this.isInitialized) return;
    this.isInitialized = true;

    const handleMessage = (event: MessageEvent) => {
      try {
        const rawData =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;

        if (!rawData || typeof rawData !== "object") return;

        const { type, requestId, payload } = rawData;

        // 1. requestId 기반 양방향 Promise 응답 매칭
        if (requestId && this.pendingRequests.has(requestId)) {
          const pending = this.pendingRequests.get(requestId)!;
          clearTimeout(pending.timer);
          this.pendingRequests.delete(requestId);
          pending.resolve(payload ?? rawData);
          return;
        }

        // 2. 레거시 하이브리드 앱 호환 매핑 (requestId 없이 오는 image-selected 등)
        if (type === "image-selected" || rawData.uri) {
          // PICK_IMAGE로 대기 중인 가장 오래된 요청 탐색
          for (const [id, pending] of this.pendingRequests.entries()) {
            if (pending.type === "PICK_IMAGE") {
              clearTimeout(pending.timer);
              this.pendingRequests.delete(id);
              pending.resolve({ uri: rawData.uri });
              return;
            }
          }
        }

        // 3. 네이티브 푸시 이벤트 리스너 브로드캐스트
        if (type && this.eventListeners.has(type)) {
          const listeners = this.eventListeners.get(type)!;
          listeners.forEach((callback) => {
            try {
              callback(payload ?? rawData);
            } catch (err) {
              console.error(`[WebView Bridge] Error in listener for ${type}:`, err);
            }
          });
        }
      } catch {
        // non-JSON 메시지는 무시
      }
    };

    window.addEventListener("message", handleMessage);
    document.addEventListener("message", handleMessage as any);

    // 구형 네이티브 window.onReceiveImagePickerResult 콜백 호환 대응
    window.onReceiveImagePickerResult = (base64Data, fileName, mimeType) => {
      for (const [id, pending] of this.pendingRequests.entries()) {
        if (pending.type === "PICK_IMAGE") {
          clearTimeout(pending.timer);
          this.pendingRequests.delete(id);
          pending.resolve({
            uri: base64Data,
            fileName: fileName || `profile_${Date.now()}.jpg`,
          });
          return;
        }
      }
    };
  }

  /**
   * 브릿지 사용 가능 여부 확인
   */
  public isAvailable(): boolean {
    return (
      typeof window !== "undefined" &&
      !!window.ReactNativeWebView &&
      typeof window.ReactNativeWebView.postMessage === "function"
    );
  }

  /**
   * [단방향 전송] 웹 ➔ 앱으로 메시지 발송 (Fire-and-forget)
   */
  public send<K extends keyof BridgeProtocol>(
    type: K,
    data?: BridgeProtocol[K]["request"],
  ): boolean {
    if (!this.isAvailable()) {
      console.warn(`[WebView Bridge] ❌ Native Bridge is not available (Browser mode)`);
      return false;
    }

    const platform = getMobilePlatform();
    const payload = data ? { ...data } : {};
    const message = JSON.stringify({ type, platform, ...payload });

    window.ReactNativeWebView!.postMessage(message);
    return true;
  }

  /**
   * [양방향 요청] 앱으로 기능을 요청하고 Promise로 응답을 대기 (Timeout 자동 보호)
   */
  public request<K extends keyof BridgeProtocol>(
    type: K,
    data?: BridgeProtocol[K]["request"],
    timeoutMs: number = 15000,
  ): Promise<BridgeProtocol[K]["response"]> {
    return new Promise((resolve, reject) => {
      if (!this.isAvailable()) {
        reject(
          new Error(
            `[WebView Bridge] Native Bridge is not available for request '${type}'`,
          ),
        );
        return;
      }

      const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      const platform = getMobilePlatform();

      // 응답 지연 시 무한 대기를 방지하는 타임아웃 타이머
      const timer = setTimeout(() => {
        if (this.pendingRequests.has(requestId)) {
          this.pendingRequests.delete(requestId);
          reject(
            new Error(
              `[WebView Bridge] Request '${type}' timed out after ${timeoutMs}ms`,
            ),
          );
        }
      }, timeoutMs);

      this.pendingRequests.set(requestId, {
        resolve,
        reject,
        timer,
        type,
      });

      const payload = data ? { ...data } : {};
      const message = JSON.stringify({
        type,
        requestId,
        platform,
        ...payload,
      });

      window.ReactNativeWebView!.postMessage(message);
    });
  }

  /**
   * [네이티브 이벤트 구독] 앱에서 발생하는 푸시 이벤트를 구독하고 클린업 함수를 반환합니다.
   */
  public on<K extends keyof NativeEventProtocol>(
    type: K,
    callback: (payload: NativeEventProtocol[K]) => void,
  ): () => void {
    if (!this.eventListeners.has(type)) {
      this.eventListeners.set(type, new Set());
    }

    const listeners = this.eventListeners.get(type)!;
    listeners.add(callback);

    // Unsubscribe 클린업 함수 반환 (메모리 누수 원천 차단)
    return () => {
      listeners.delete(callback);
      if (listeners.size === 0) {
        this.eventListeners.delete(type);
      }
    };
  }
}

/**
 * 전역 싱글톤 브릿지 인스턴스
 */
export const bridge = new WebViewBridge();

// ============================================================================
// 3. 기존 코드 100% 하위 호환성 유지 래퍼 유틸리티
// ============================================================================

/**
 * @deprecated bridge.send() 사용을 권장합니다.
 */
export const postMessageToNative = (type: string, data?: any) => {
  return bridge.send(type as any, data);
};

/**
 * 라이브 액티비티 / 안드로이드 포그라운드 알림 통합 유틸리티
 */
export const liveActivityBridge = {
  start: (params: LiveActivityStartParams) => {
    const platform = getMobilePlatform();
    const type =
      platform === "android"
        ? "ANDROID_FOREGROUND_SERVICE_START"
        : "LIVE_ACTIVITY_START";
    return bridge.send(type, { data: params });
  },

  update: (params: Partial<LiveActivityUpdateParams>) => {
    const platform = getMobilePlatform();
    const type =
      platform === "android"
        ? "ANDROID_FOREGROUND_SERVICE_UPDATE"
        : "LIVE_ACTIVITY_UPDATE";
    return bridge.send(type, { data: params });
  },

  end: () => {
    const platform = getMobilePlatform();
    const type =
      platform === "android"
        ? "ANDROID_FOREGROUND_SERVICE_END"
        : "LIVE_ACTIVITY_END";
    return bridge.send(type);
  },

  scheduleNotification: (seconds: number, title: string, body: string) => {
    return bridge.send("NOTIFICATION_SCHEDULE", {
      seconds,
      title,
      body,
    });
  },

  cancelNotification: () => {
    return bridge.send("NOTIFICATION_CANCEL");
  },

  setModalState: (isOpen: boolean) => {
    return bridge.send("MODAL_STATE", { isOpen });
  },
};

/**
 * 안드로이드 전용 네이티브 기능 유틸리티
 */
export const androidBridge = {
  vibrate: (pattern: number[] = [0, 100]) => {
    return bridge.send("ANDROID_VIBRATE", { pattern });
  },
};
