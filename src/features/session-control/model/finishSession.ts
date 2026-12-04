import { clearLocalSession, loadLocalSession, saveLocalSession } from "@/entities/session/model/localSessionStorage";
import { addToSyncQueue, loadSyncQueue } from "@/entities/session/model/syncQueue";
import type { LocalSessionData } from "@/entities/session/model/types";

export const finishSession = async (
  sync: (session: LocalSessionData) => Promise<unknown>, storage: Storage = localStorage,
): Promise<"synced" | "queued"> => {
  const session = loadLocalSession(storage);
  if (!session) throw new Error("진행 중인 운동 기록이 없습니다.");
  if (loadSyncQueue(storage).pending.length) throw new Error("기존 전송 대기 기록을 먼저 재전송해 주세요.");
  const completed: LocalSessionData = {
    ...session, endedAt: session.endedAt ?? new Date().toISOString(), status: "COMPLETED", isSynced: false,
  };
  saveLocalSession(completed, storage);
  try {
    await sync(completed);
  } catch {
    addToSyncQueue(completed, storage);
    clearLocalSession(storage);
    return "queued";
  }
  clearLocalSession(storage);
  return "synced";
};
