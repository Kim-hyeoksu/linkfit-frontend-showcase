import type { LocalSessionData } from "./localSessionStorage";
import type { ActiveSessionDto } from "./types";
import { v4 as uuidv4 } from "uuid";

/**
 * 동기화 대기 중인 세션
 */
export interface PendingSync {
  id: string;
  sessionData: LocalSessionData;
  createdAt: string;
  retryCount: number;
}

/**
 * 동기화 큐 상태
 */
export interface SyncQueueState {
  pending: PendingSync[];
}

const SYNC_QUEUE_KEY = "sync_queue";
const MAX_RETRY_COUNT = 3;
const MAX_AGE_DAYS = 7;

/**
 * 동기화 큐 로드
 */
const loadSyncQueue = (): SyncQueueState => {
  try {
    const data = localStorage.getItem(SYNC_QUEUE_KEY);
    if (!data) return { pending: [] };
    return JSON.parse(data) as SyncQueueState;
  } catch (error) {
    console.error("Failed to load sync queue:", error);
    return { pending: [] };
  }
};

/**
 * 동기화 큐 저장
 */
const saveSyncQueue = (queue: SyncQueueState): void => {
  try {
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
  } catch (error) {
    console.error("Failed to save sync queue:", error);
  }
};

/**
 * 동기화 큐에 추가
 */
export const addToSyncQueue = (sessionData: LocalSessionData): void => {
  const newItem: PendingSync = {
    id: uuidv4(),
    sessionData: {
      ...sessionData,
      status: "COMPLETED",
      isSynced: false,
    },
    createdAt: new Date().toISOString(),
    retryCount: 0,
  };

  // 대기 상태 세션이 항상 최대 1개만 존재하도록 기존 내역을 비우고 최신 1개만 유지합니다.
  const queue: SyncQueueState = {
    pending: [newItem],
  };
  saveSyncQueue(queue);
};

/**
 * 동기화 큐에서 제거
 */
export const removeFromSyncQueue = (id: string): void => {
  const queue = loadSyncQueue();
  queue.pending = queue.pending.filter((item) => item.id !== id);
  saveSyncQueue(queue);
};

/**
 * 재시도 횟수 증가
 */
export const incrementRetryCount = (id: string): void => {
  const queue = loadSyncQueue();
  const item = queue.pending.find((item) => item.id === id);

  if (item) {
    item.retryCount += 1;

    // 최대 재시도 횟수 초과 시 안내 로그만 찍고 삭제는 하지 않음 (영구 보존)
    if (item.retryCount >= MAX_RETRY_COUNT) {
      console.warn(
        `Sync item ${id} exceeded max retry count, keeping it for manual sync`,
      );
    }

    saveSyncQueue(queue);
  }
};

/**
 * 오래된 항목 정리 (7일 이상 경과)
 */
export const cleanupOldItems = (): void => {
  const queue = loadSyncQueue();
  const now = Date.now();
  const maxAgeMs = MAX_AGE_DAYS * 24 * 60 * 60 * 1000;

  const filteredPending = queue.pending.filter((item) => {
    const createdAt = new Date(item.createdAt).getTime();
    return now - createdAt <= maxAgeMs;
  });

  if (filteredPending.length !== queue.pending.length) {
    console.log(
      `Cleaned up ${queue.pending.length - filteredPending.length} old sync items`,
    );
    queue.pending = filteredPending;
    saveSyncQueue(queue);
  }
};

/**
 * 동기화 큐 처리
 * @param syncFunction 실제 동기화를 수행하는 함수 (ActiveSessionDto 반환)
 */
export const processSyncQueue = async (
  syncFunction: (sessionData: LocalSessionData) => Promise<ActiveSessionDto>,
): Promise<{ success: number; failed: number }> => {
  // 오래된 항목 먼저 정리
  cleanupOldItems();

  const queue = loadSyncQueue();
  let successCount = 0;
  let failedCount = 0;

  // 순차적으로 동기화 시도
  for (const item of queue.pending) {
    try {
      await syncFunction(item.sessionData);
      removeFromSyncQueue(item.id);
      successCount++;
    } catch (error) {
      console.error(`Failed to sync session ${item.id}:`, error);
      incrementRetryCount(item.id);
      failedCount++;
    }
  }

  return { success: successCount, failed: failedCount };
};

/**
 * 동기화 큐 상태 조회
 */
export const getSyncQueueStatus = (): {
  pending: number;
  items: PendingSync[];
} => {
  const queue = loadSyncQueue();
  return {
    pending: queue.pending.length,
    items: queue.pending,
  };
};

/**
 * 동기화 큐 전체 삭제
 */
export const clearSyncQueue = (): void => {
  try {
    localStorage.removeItem(SYNC_QUEUE_KEY);
  } catch (error) {
    console.error("Failed to clear sync queue:", error);
  }
};
