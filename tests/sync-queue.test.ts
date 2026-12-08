// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addToSyncQueue, cleanupOldItems, clearSyncQueue, getSyncQueueStatus, processSyncQueue } from "@/entities/session/model/syncQueue";
import type { ActiveSessionDto } from "@/entities/session/model/types";
import { createDemoSession } from "./fixtures/session";

describe("원본 재전송 큐", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());
  it("최신 항목 하나만 유지", () => {
    addToSyncQueue(createDemoSession());
    addToSyncQueue({ ...createDemoSession(), planId: 202 });
    expect(getSyncQueueStatus().pending).toBe(1);
    expect(getSyncQueueStatus().items[0].sessionData.planId).toBe(202);
  });
  it("전송 성공 제거·실패 보존 및 재시도 횟수 증가", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    addToSyncQueue(createDemoSession());
    expect(await processSyncQueue(async () => { throw new Error("offline"); })).toEqual({ success: 0, failed: 1 });
    expect(getSyncQueueStatus().items[0].retryCount).toBe(1);
    expect(await processSyncQueue(async () => ({ id: 1000 }) as ActiveSessionDto)).toEqual({ success: 1, failed: 0 });
    expect(getSyncQueueStatus().pending).toBe(0);
  });
  it("7일 경과 항목 정리 및 명시적 초기화", () => {
    addToSyncQueue(createDemoSession());
    const queue = JSON.parse(localStorage.getItem("sync_queue")!);
    queue.pending[0].createdAt = new Date(Date.now() - 8 * 86400000).toISOString();
    localStorage.setItem("sync_queue", JSON.stringify(queue));
    cleanupOldItems(); expect(getSyncQueueStatus().pending).toBe(0);
    addToSyncQueue(createDemoSession()); clearSyncQueue(); expect(getSyncQueueStatus().pending).toBe(0);
  });
});
