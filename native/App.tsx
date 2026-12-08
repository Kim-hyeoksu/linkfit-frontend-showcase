// App.tsx
// React Native 앱의 최상위 컴포넌트

import React, { useEffect, useRef, useState } from 'react';
console.log('[LinkFit] App.tsx loaded');
import {
  NativeEventEmitter,
  NativeModules,
  StyleSheet,
  Alert,
  Platform,
  AlertButton,
  AlertOptions,
  ActionSheetIOS,
  View,
  BackHandler,
  ToastAndroid,
  StatusBar,
  Vibration,
  PermissionsAndroid,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  appleAuth,
  AppleButton,
} from '@invertase/react-native-apple-authentication';
import PushNotification, {
  PushNotificationOptions,
} from 'react-native-push-notification';
import notifee, {
  TimestampTrigger,
  TriggerType,
  AndroidImportance,
  AlarmType,
} from '@notifee/react-native';
import PushNotificationIOS from '@react-native-community/push-notification-ios';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import EncryptedStorage from 'react-native-encrypted-storage';
import {
  launchImageLibrary,
  launchCamera,
  ImageLibraryOptions,
  CameraOptions,
  ImagePickerResponse,
} from 'react-native-image-picker';
import { usePushNotification } from './features/push-notification/model/usePushNotification';
import { WEBVIEW_BASE_URL, APP_CONFIG } from './shared/config';
import BootSplash from 'react-native-bootsplash';

const { LiveActivityManager: LiveActivityModule } = NativeModules;
console.log(
  '[LinkFit] LiveActivityManager Module Loaded:',
  !!LiveActivityModule,
);
const liveActivityEmitter = LiveActivityModule
  ? new NativeEventEmitter(LiveActivityModule)
  : null;

// 1. Next.js 웹뷰에서 전달받을 메시지 인터페이스 정의
// 이 인터페이스는 웹뷰에서 postMessage를 통해 전달될 JSON 데이터의 구조를 명확히 합니다.
interface WebViewMessageData {
  type:
    | 'TIMER_FINISHED'
    | 'NOTIFICATION_SCHEDULE'
    | 'NOTIFICATION_CANCEL'
    | 'OAuthSuccess'
    | 'upload-image'
    | 'choose-image'
    | 'PICK_IMAGE'
    | 'LIVE_ACTIVITY_START'
    | 'LIVE_ACTIVITY_UPDATE'
    | 'LIVE_ACTIVITY_END'
    | 'APPLE_LOGIN'
    | 'WITHDRAW_SUCCESS'
    | 'ANDROID_VIBRATE'
    | 'ANDROID_SHOW_TOAST'
    | 'ANDROID_FOREGROUND_SERVICE_START'
    | 'ANDROID_FOREGROUND_SERVICE_UPDATE'
    | 'ANDROID_FOREGROUND_SERVICE_END'
    | 'DRAG_START'
    | 'DRAG_END';
  platform?: 'ios' | 'android' | 'web';
  title?: string;
  body?: string;
  message?: string;
  seconds?: number;
  accessToken?: string;
  pattern?: number[];
  data?: any;
}

import { LiveActivity } from './shared/lib/live-activity';

const App: React.FC = () => {
  console.log('[LinkFit] App component rendering...');

  const fcmTokenRef = useRef<string | null>(null); // FCM 토큰 보관용 Ref
  const pendingDeepLinkRef = useRef<string | null>(null); // 앱 종료 상태에서 켜질 때 딥링크 보관용 Ref

  const [webViewUrl, setWebViewUrl] = React.useState(`${WEBVIEW_BASE_URL}/`);
  const [refreshing, setRefreshing] = React.useState(false);
  const [isDraggingCard, setIsDraggingCard] = React.useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    if (webViewRef.current) {
      webViewRef.current.reload();
    }
    setTimeout(() => {
      setRefreshing(false);
    }, 1200);
  }, []);

  // 알림 클릭 시 실행될 핸들러
  const handleNotificationOpen = (url: string) => {
    console.log('[LinkFit] Sending notification deep link to WebView:', url);

    if (webViewRef.current && url) {
      // 🎯 이미 앱이 켜져서 메시지를 보낼 때는 pendingDeepLinkRef를 비워 handleWebViewLoadEnd의 2차 중복 발송 차단!
      pendingDeepLinkRef.current = null;
      webViewRef.current.postMessage(
        JSON.stringify({
          type: 'NOTIFICATION_CLICK',
          link: url,
        }),
      );
    } else {
      // 앱이 완전히 꺼져 있을 때(Cold Start)만 보관하여 handleWebViewLoadEnd 시점에 1회 발송
      pendingDeepLinkRef.current = url;
    }
  };

  // FCM 토큰을 웹뷰로 전송하는 공통 함수
  const sendTokenToWebView = (token: string) => {
    if (webViewRef.current && token) {
      console.log('[LinkFit] Sending FCM Token to WebView...');
      const message = JSON.stringify({
        type: 'FCM_TOKEN',
        token: token,
        deviceType: Platform.OS, // 'ios' 또는 'android' 주입
      });
      webViewRef.current.postMessage(message);
    }
  };

  // FCM 토큰 수신 시 호출됨
  const handleTokenReceived = (token: string) => {
    fcmTokenRef.current = token; // 리프레시나 재로딩 시 사용을 위해 보관
    sendTokenToWebView(token);
  };

  // 웹뷰 로딩이 끝났을 때 호출됨
  const handleWebViewLoadEnd = () => {
    // 네이티브 스플래시 숨기기 (웹뷰 로드가 완료된 시점에 부드럽게)
    BootSplash.hide({ fade: true });

    if (fcmTokenRef.current) {
      console.log('[LinkFit] WebView loaded, re-sending stored FCM Token...');
      sendTokenToWebView(fcmTokenRef.current);
    }

    // 🎯 백그라운드/앱 종료 상태에서 열렸을 때 보관된 딥링크를 웹뷰 로드 후 안전하게 1회만 보냄!
    if (pendingDeepLinkRef.current && webViewRef.current) {
      const link = pendingDeepLinkRef.current;
      pendingDeepLinkRef.current = null; // ⚠️ 무한루프 방지를 위해 즉시 보관된 딥링크를 비움!
      console.log(
        '[LinkFit] WebView loaded, sending pending deep link once:',
        link,
      );
      setTimeout(() => {
        webViewRef.current?.postMessage(
          JSON.stringify({
            type: 'NOTIFICATION_CLICK',
            link: link,
          }),
        );
      }, 500);
    }
  };

  // 포그라운드 매칭 알림 수신 시 웹뷰로 즉시 모달 요청
  const handleMatchingReceivedInForeground = (url: string) => {
    console.log(
      '[LinkFit] Foreground matching request. Sending modal message to WebView...',
      url,
    );
    if (webViewRef.current) {
      webViewRef.current.postMessage(
        JSON.stringify({
          type: 'MATCHING_REQUEST_MODAL',
          url,
        }),
      );
    }
  };

  usePushNotification(
    handleNotificationOpen,
    handleTokenReceived,
    handleMatchingReceivedInForeground,
  ); // 콜백 전달
  const webViewRef = useRef<WebView>(null);
  const canGoBackRef = useRef<boolean>(false);
  const backPressTimeRef = useRef<number>(0);
  const [isAtTop, setIsAtTop] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // 안드로이드 하드웨어 뒤로가기 버튼 처리
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const onBackPress = () => {
      if (canGoBackRef.current && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }

      const now = Date.now();
      if (now - backPressTimeRef.current < 2000) {
        BackHandler.exitApp();
        return true;
      }

      backPressTimeRef.current = now;
      ToastAndroid.show(
        '뒤로가기 버튼을 한 번 더 누르면 종료됩니다.',
        ToastAndroid.SHORT,
      );
      return true;
    };

    const backHandlerSubscription = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress,
    );

    return () => backHandlerSubscription.remove();
  }, []);

  // Live Activity 타이머 관리
  const liveActivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const liveActivityDataRef = useRef<any>(null);

  async function storeUserSession(accessToken: string | undefined) {
    try {
      await EncryptedStorage.setItem(
        'access_token',
        JSON.stringify({
          accessToken,
        }),
      );
      const token = await EncryptedStorage.getItem('access_token');
      console.log('EncryptedStorage.getItem', token);
    } catch (error) {
      // There was an error on the native side
    }
  }

  // Apple 로그인 핸들러
  const handleAppleLogin = async () => {
    try {
      const appleAuthRequestResponse = await appleAuth.performRequest({
        requestedOperation: appleAuth.Operation.LOGIN,
        requestedScopes: [appleAuth.Scope.EMAIL, appleAuth.Scope.FULL_NAME],
      });

      const { identityToken, email, fullName } = appleAuthRequestResponse;

      if (!identityToken) {
        throw new Error('Apple Sign-In failed - no identity token returned');
      }

      // 💡 PC 브라우저 테스트 및 백엔드 디버깅을 위해 Metro 터미널 창에 identityToken을 아주 크게 출력합니다.
      console.log(
        '\n=================== 🍏 APPLE IDENTITY TOKEN 복사용 (복사해 가세요!) ===================',
      );
      console.log(identityToken);
      console.log(
        '==================================================================================\n',
      );

      const nameStr = fullName
        ? `${fullName.givenName || ''} ${fullName.familyName || ''}`.trim()
        : null;

      // 💡 네이티브에서 백엔드를 직접 호출하지 않고, WebView(Next.js) 측 전역 함수로 데이터를 인젝션합니다.
      // 이렇게 하면 Next.js 측의 Cookie Jar에 HttpOnly 쿠키(refresh_token)가 정상 주입되며, 세션 관리가 카카오와 완벽히 통일됩니다.
      if (webViewRef.current) {
        const payload = {
          identityToken,
          email: email || null,
          fullName: nameStr || null,
        };

        const script = `
          if (window.onAppleLoginSuccess) {
            window.onAppleLoginSuccess(${JSON.stringify(payload)});
          } else {
            console.error("window.onAppleLoginSuccess 함수를 찾을 수 없습니다.");
          }
          true;
        `;
        webViewRef.current.injectJavaScript(script);
      }
    } catch (error: any) {
      if (error.code === appleAuth.Error.CANCELED) {
        console.log('Apple Login Canceled');
      } else {
        console.error('Apple Login Error:', error);
        Alert.alert('로그인 실패', 'Apple 로그인 중 오류가 발생했습니다.');
      }

      // 💡 실패/취소 시 웹뷰의 isPending 로딩 상태를 즉시 해제해 주기 위한 스크립트 실행
      if (webViewRef.current) {
        const cancelScript = `
          if (window.onAppleLoginCancel) {
            window.onAppleLoginCancel();
          }
          true;
        `;
        webViewRef.current.injectJavaScript(cancelScript);
      }
    }
  };

  useEffect(() => {
    // 💡 안드로이드 13+ (API 33) 푸시/로컬 알림 런타임 권한 동적 요청
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      ).then(result => {
        console.log('[LinkFit] Android 13+ Notification Permission:', result);
      });
    }

    // 2. 푸시 알림 기본 설정
    // PushNotificationOptions는 onNotification 등의 콜백 함수 시그니처를 포함합니다.
    PushNotification.configure({
      onRegister: function (token) {
        console.log('FCM/APNS TOKEN:', token);
      },

      // onNotification 콜백 함수의 notification 인자 타입 처리 개선
      // 라이브러리의 타입 정의를 따르기 위해 notification 매개변수에 명시적인 타입 단언을 사용합니다.
      // 이렇게 하면 PushNotification.configure의 타입 검사를 통과하면서, 내부에서는 필요한 속성에 접근할 수 있습니다.
      onNotification: function (notification: any) {
        // 가장 넓은 타입 any를 사용하여 유연하게 처리
        console.log('NOTIFICATION:', notification);

        // Alert.alert에서 사용할 버튼과 옵션 타입 명시 (이전 에러 해결)
        const alertButtons: AlertButton[] = [{ text: '확인' }];
        const alertOptions: AlertOptions = { cancelable: false };

        // notification.title 및 notification.message 안전하게 접근 및 타입 변환 (이전 에러 해결)
        // notification.title이 없을 경우, notification.data.title을 시도하고, 최종적으로 기본값 사용
        const notificationTitle =
          notification.title ||
          notification.data?.title ||
          notification.data?.['gcm.notification.title'] || // Firebase 등의 경우
          '알림';

        // notification.message가 string이 아닌 경우를 대비하여 JSON.stringify 사용 (이전 에러 해결)
        const notificationMessage =
          typeof notification.message === 'string'
            ? notification.message
            : notification.message
            ? JSON.stringify(notification.message)
            : '알림 메시지';

        // 안드로이드 & iOS 포그라운드(앱이 켜져 있을 때) 알림 팝업 보장 처리
        if (notification.foreground && !notification.userInteraction) {
          if (Platform.OS === 'ios') {
            Alert.alert(
              notificationTitle,
              notificationMessage,
              alertButtons,
              alertOptions,
            );
          } else if (Platform.OS === 'android') {
            PushNotification.localNotification({
              id: '9999',
              channelId: 'timer-alert-v3',
              title: notificationTitle,
              message: notificationMessage,
              playSound: true,
              soundName: 'default',
              vibrate: true,
              vibration: 1000,
              importance: 'high',
              priority: 'high',
            });
          }
        }

        // iOS 포그라운드 알림 처리가 완료되었음을 시스템에 알림 (필수)
        notification.finish(PushNotificationIOS.FetchResult.NoData);
      },

      onAction: function (notification) {
        console.log('ACTION:', notification.action);
        console.log('NOTIFICATION_ON_ACTION:', notification);
      },
      onRegistrationError: function (err) {
        console.error('알림 등록 오류:', err.message, err);
      },
      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },
      popInitialNotification: true, // 앱 시작 시 초기 알림이 있다면 팝업
      requestPermissions: true, // 앱 실행 시 알림 권한 요청 (처음 한 번)
    } as PushNotificationOptions); // configure 객체 전체를 PushNotificationOptions 타입으로 단언

    // 3. Android 알림 채널 생성 (Android O/8.0 이상 필수 - High Importance 헤드업 보장)
    PushNotification.createChannel(
      {
        channelId: 'timer-alert-v3',
        channelName: '운동 타이머 알림',
        channelDescription: '운동 휴식 타이머 종료 알림입니다.',
        playSound: true,
        soundName: 'default',
        importance: 4, // 4 = Importance.HIGH (상단 헤드업 팝업 보장)
        vibrate: true,
      },
      created => console.log(`'timer-alert-v3' 채널 생성됨: ${created}`),
    );

    // 💡 라이브 액티비티 위젯 버튼 액션 리스너
    const activitySubscription = liveActivityEmitter?.addListener(
      'LIVE_ACTIVITY_ACTION',
      (data: { action: 'COMPLETE' | 'SKIP' }) => {
        console.log('[LinkFit] Live Activity Action Received:', data.action);
        if (webViewRef.current) {
          webViewRef.current.postMessage(
            JSON.stringify({
              type: 'LIVE_ACTIVITY_ACTION',
              action: data.action,
            }),
          );
        }
      },
    );

    return () => {
      activitySubscription?.remove();
    };
  }, []); // 컴포넌트 마운트 시 한 번만 실행

  // 💡 이미지 선택 후 → 웹뷰로 전송
  const sendImageToWebView = (uri: string) => {
    if (webViewRef.current) {
      webViewRef.current.postMessage(
        JSON.stringify({
          type: 'image-selected',
          uri,
        }),
      );
    }
  };

  // 💡 카메라 실행
  const openCamera = () => {
    launchCamera(
      {
        mediaType: 'photo',
        includeBase64: false,
      },
      res => {
        if (res?.assets?.[0]?.uri) {
          sendImageToWebView(res.assets[0].uri);
        }
      },
    );
  };

  // 💡 갤러리 실행
  const openGallery = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        includeBase64: true,
      },
      res => {
        if (res?.assets?.[0]) {
          const { type, base64 } = res.assets[0];
          if (type && base64) {
            const dataUrl = `data:${type};base64,${base64}`;
            sendImageToWebView(dataUrl);
          }
        }
      },
    );
  };

  // 💡 ActionSheetIOS / Android Alert (카메라/갤러리 선택 UI)
  const showImagePickerSheet = () => {
    if (Platform.OS === 'android') {
      Alert.alert(
        '사진 선택',
        '사진을 업로드할 위치를 선택해 주세요.',
        [
          { text: '카메라로 촬영', onPress: openCamera },
          { text: '갤러리에서 선택', onPress: openGallery },
          { text: '취소', style: 'cancel' },
        ],
        { cancelable: true },
      );
    } else {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['카메라로 촬영', '갤러리에서 선택', '취소'],
          cancelButtonIndex: 2,
        },
        index => {
          if (index === 0) openCamera();
          if (index === 1) openGallery();
        },
      );
    }
  };

  // 4. 웹뷰에서 메시지가 왔을 때 처리하는 함수
  const handleWebViewMessage = async (event: WebViewMessageEvent) => {
    try {
      const message: WebViewMessageData = JSON.parse(event.nativeEvent.data);
      console.log('웹뷰에서 받은 메시지:', message);

      if (message.type === 'MODAL_STATE') {
        if (typeof (message as any).isOpen === 'boolean') {
          setIsModalOpen((message as any).isOpen);
        }
      } else if (message.type === 'SCROLL_POSITION') {
        if (typeof (message as any).isAtTop === 'boolean') {
          setIsAtTop((message as any).isAtTop);
        }
      } else if (message.type === 'TIMER_FINISHED') {
        // Next.js 웹에서 보낸 'TIMER_FINISHED' 메시지를 처리하여 로컬 알림 생성
        try {
          const channelId = await notifee.createChannel({
            id: 'notifee-timer-alert',
            name: '운동 타이머 알림',
            importance: AndroidImportance.HIGH,
            sound: 'default',
            vibration: true,
          });

          await notifee.displayNotification({
            id: 'notifee-timer-rest',
            title: message.title || '운동 알림! 🎉',
            body: message.body || '설정한 시간이 경과했습니다.',
            android: {
              channelId,
              importance: AndroidImportance.HIGH,
              pressAction: { id: 'default' },
            },
          });
          console.log('[Notifee] Instant notification displayed');
        } catch (err) {
          console.error('[Notifee] Instant notification error:', err);
        }
      } else if (message.type === 'NOTIFICATION_SCHEDULE') {
        // 💡 백그라운드를 위한 예약 알림 설정 (현재 시간 + X초 후)
        const secondsNum = Number(message.seconds) || 0;
        const fireTimestamp = Date.now() + secondsNum * 1000;

        try {
          const channelId = await notifee.createChannel({
            id: 'notifee-timer-alert',
            name: '운동 타이머 알림',
            importance: AndroidImportance.HIGH,
            sound: 'default',
            vibration: true,
          });

          const trigger: TimestampTrigger = {
            type: TriggerType.TIMESTAMP,
            timestamp: fireTimestamp,
            alarmManager: {
              type: AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE,
            },
          };

          await notifee.createTriggerNotification(
            {
              id: 'notifee-timer-rest',
              title: message.title || '휴식 완료! 🎉',
              body: message.body || '다음 세트를 진행할 시간입니다.',
              android: {
                channelId,
                importance: AndroidImportance.HIGH,
                pressAction: { id: 'default' },
              },
            },
            trigger,
          );
          console.log(
            `[Notifee] Trigger notification scheduled: ${secondsNum}s later (${new Date(
              fireTimestamp,
            ).toISOString()})`,
          );
        } catch (error) {
          console.error('[Notifee] Trigger Schedule Error:', error);
        }
      } else if (message.type === 'NOTIFICATION_CANCEL') {
        // 💡 타이머 스킵 시 이미 예약된 알림 취소
        try {
          await notifee.cancelNotification('notifee-timer-rest');
          await notifee.cancelAllNotifications();
          console.log('[Notifee] All notifications canceled');
        } catch (err) {
          console.error('[Notifee] Cancel error:', err);
        }
      } else if (message.type === 'OAuthSuccess') {
        // 토큰 저장
        await storeUserSession(message.accessToken);
      } else if (message.type === 'WITHDRAW_SUCCESS') {
        console.log('[LinkFit] User withdrew account. Cleaning up session...');
        // 1. 네이티브 안전한 저장소의 세션 키 삭제
        await EncryptedStorage.removeItem('access_token');

        // 2. 푸시 알림 등록 상태 및 캐시 삭제
        fcmTokenRef.current = null;

        Alert.alert('탈퇴 완료', '회원 탈퇴가 안전하게 처리되었습니다.', [
          {
            text: '확인',
            onPress: () => {
              // 3. 웹뷰를 로그인 페이지로 리다이렉트
              webViewRef.current?.injectJavaScript(
                `window.location.href = '/login';`,
              );
            },
          },
        ]);
      } else if (
        message.type === 'choose-image' ||
        message.type === 'upload-image' ||
        message.type === 'PICK_IMAGE'
      ) {
        console.log(`[LinkFit] 이미지 선택 요청 수신 (${message.type})`);
        showImagePickerSheet();
      } else if (message.type === 'LIVE_ACTIVITY_START') {
        const {
          exerciseName,
          totalSets,
          currentSet,
          currentReps,
          currentWeight,
          totalTime,
          planTotalSets,
          planCompletedSets,
        } = message.data;
        LiveActivity.start(
          exerciseName,
          totalSets,
          currentSet,
          currentReps,
          currentWeight,
          totalTime,
          planTotalSets,
          planCompletedSets,
        );
        console.log(
          '[LiveActivity] Start:',
          exerciseName,
          `(Plan: ${planCompletedSets}/${planTotalSets})`,
        );
      } else if (message.type === 'LIVE_ACTIVITY_UPDATE') {
        const {
          exerciseName,
          totalSets,
          currentSet,
          currentReps,
          currentWeight,
          restEndTime,
          isResting,
          totalTime,
          planTotalSets,
          planCompletedSets,
        } = message.data;
        console.log('[LiveActivity] 🟢 Received update:', {
          restEndTime,
          isResting,
          restEndTimeType: typeof restEndTime,
          restEndDate: restEndTime
            ? new Date(restEndTime).toISOString()
            : 'null',
        });

        // 기존 타이머 정리
        if (liveActivityTimerRef.current) {
          clearInterval(liveActivityTimerRef.current);
          liveActivityTimerRef.current = null;
        }

        // 데이터 저장
        liveActivityDataRef.current = {
          exerciseName,
          totalSets,
          currentSet,
          currentReps,
          currentWeight,
          totalTime,
          planTotalSets,
          planCompletedSets,
        };

        // 휴식 중이고 60초 이상이면 RN 타이머 시작
        if (isResting && restEndTime) {
          const initialRemaining = Math.max(
            0,
            Math.ceil((restEndTime - Date.now()) / 1000),
          );

          console.log(
            '[LiveActivity] ⏱️ RN Timer 시작:',
            initialRemaining,
            '초',
          );

          // 즉시 한 번 업데이트
          LiveActivity.update(
            exerciseName,
            totalSets,
            currentSet,
            currentReps,
            currentWeight,
            restEndTime,
            true,
            totalTime,
            planTotalSets,
            planCompletedSets,
          );

          // 60초 이상일 때만 타이머 시작
          if (initialRemaining > 60) {
            liveActivityTimerRef.current = setInterval(() => {
              const currentRemaining = Math.max(
                0,
                Math.ceil((restEndTime - Date.now()) / 1000),
              );

              console.log(
                '[LiveActivity] ⏲️ RN Timer tick:',
                currentRemaining,
                '초',
              );

              // 60초 이하 도달 시 타이머 정지
              if (currentRemaining <= 60) {
                console.log('[LiveActivity] ✋ 60초 이하 도달, RN Timer 정지');
                if (liveActivityTimerRef.current) {
                  clearInterval(liveActivityTimerRef.current);
                  liveActivityTimerRef.current = null;
                }
                return;
              }

              // Live Activity 업데이트
              if (liveActivityDataRef.current) {
                const data = liveActivityDataRef.current;
                LiveActivity.update(
                  data.exerciseName,
                  data.totalSets,
                  data.currentSet,
                  data.currentReps,
                  data.currentWeight,
                  restEndTime,
                  true,
                  data.totalTime,
                  data.planTotalSets,
                  data.planCompletedSets,
                );
              }
            }, 1000); // 1초마다
          }
        } else {
          // 휴식 아니면 즉시 업데이트만
          LiveActivity.update(
            exerciseName,
            totalSets,
            currentSet,
            currentReps,
            currentWeight,
            restEndTime || 0,
            isResting,
            totalTime,
            planTotalSets,
            planCompletedSets,
          );
        }

        console.log(
          '[LiveActivity] Update:',
          exerciseName,
          `${currentSet}set`,
          `(Plan: ${planCompletedSets}/${planTotalSets})`,
        );
      } else if (message.type === 'APPLE_LOGIN') {
        handleAppleLogin();
      } else if (message.type === 'LIVE_ACTIVITY_END') {
        LiveActivity.end();
        console.log('[LiveActivity] End');
      } else if (message.type === 'ANDROID_VIBRATE') {
        if (Platform.OS === 'android') {
          Vibration.vibrate(message.pattern || [0, 100]);
        }
      } else if (message.type === 'ANDROID_FOREGROUND_SERVICE_START') {
        console.log(
          '[Android Foreground Service] Start received:',
          message.data,
        );
      } else if (message.type === 'ANDROID_FOREGROUND_SERVICE_UPDATE') {
        console.log(
          '[Android Foreground Service] Update received:',
          message.data,
        );
      } else if (message.type === 'ANDROID_FOREGROUND_SERVICE_END') {
        console.log('[Android Foreground Service] End received');
      } else if (message.type === 'DRAG_START') {
        setIsDraggingCard(true);
      } else if (message.type === 'DRAG_END') {
        setIsDraggingCard(false);
      } else {
        console.warn(`알 수 없는 메시지 타입: ${message.type}`);
      }
    } catch (error) {
      const originalData = event.nativeEvent.data;
      // 특정 내부 메시지(예: 브라우저 내부 알림 등)는 무시하거나 상세 로그를 남깁니다.
      if (typeof originalData === 'string' && !originalData.startsWith('{')) {
        console.log('[WebView] 비-JSON 메시지 수신 (무시 가능):', originalData);
      } else {
        console.error(
          '웹뷰 메시지 파싱 오류:',
          error,
          '원본 데이터:',
          originalData,
        );
      }
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#ffffff"
          translucent={false}
        />
        <ScrollView
          contentContainerStyle={{ flex: 1 }}
          scrollEnabled={!isDraggingCard && !refreshing}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#0ea5e9"
              colors={['#0ea5e9']}
              enabled={!isDraggingCard && isAtTop && !isModalOpen}
            />
          }
        >
          <WebView
            ref={webViewRef}
            source={{ uri: webViewUrl }}
            onLoadEnd={() => {
              handleWebViewLoadEnd();
              setRefreshing(false);
            }}
            onNavigationStateChange={navState => {
              canGoBackRef.current = navState.canGoBack;
            }}
            onMessage={handleWebViewMessage}
            style={styles.webview}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            allowFileAccess={false}
            webviewDebuggingEnabled={true}
            scalesPageToFit={false}
            allowsBackForwardNavigationGestures={true}
            overScrollMode="never"
            injectedJavaScriptBeforeContentLoaded={`
              window.isReactNativeWebView = true;
              (function() {
                var lastIsAtTop = true;
                function checkScroll() {
                  var atTop = window.scrollY <= 2;
                  if (atTop !== lastIsAtTop) {
                    lastIsAtTop = atTop;
                    if (window.ReactNativeWebView) {
                      window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'SCROLL_POSITION',
                        isAtTop: atTop
                      }));
                    }
                  }
                }
                window.addEventListener('scroll', checkScroll, { passive: true });
                document.addEventListener('DOMContentLoaded', checkScroll);
              })();
              true;
            `}
          />
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
  },
  webview: {
    flex: 1,
  },
});

export default App;
