"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAtom } from "jotai";
import {
  addLocalExercise,
  addLocalSet,
  clearLocalSession,
  deleteLocalExercise,
  deleteLocalSet,
  getResumePosition,
  loadLocalSession,
  saveLocalSession,
  updateLocalSet,
} from "@/entities/session/model/localSessionStorage";
import {
  sessionReturnUrlAtom,
  sessionStateAtom,
} from "@/entities/session/model/sessionAtoms";
import {
  loadSyncQueue,
  processSyncQueue,
  SYNC_QUEUE_KEY,
} from "@/entities/session/model/syncQueue";
import type {
  LocalSessionData,
  SyncQueueState,
} from "@/entities/session/model/types";
import { buildSyncRequest, syncSession } from "../api/syncSession";
import {
  createDemoExercise,
  createDemoSession,
  createDemoSet,
} from "../model/demoSession";
import { finishSession } from "../model/finishSession";

interface Props {
  synchronize?: typeof syncSession;
}

export function SessionDemo({ synchronize = syncSession }: Props) {
  const [session, setSession] = useState<LocalSessionData | null>(null);
  const [queue, setQueue] = useState<SyncQueueState>({ pending: [] });
  const [rest, setRest] = useAtom(sessionStateAtom);
  const [returnUrl, setReturnUrl] = useAtom(sessionReturnUrlAtom);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const [fail, setFail] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [requests, setRequests] = useState(0);
  const [now, setNow] = useState(0);
  const [lastRequest, setLastRequest] = useState<ReturnType<
    typeof buildSyncRequest
  > | null>(null);

  const reload = useCallback(() => {
    try {
      setSession(loadLocalSession());
      setQueue(loadSyncQueue());
    } catch {
      setError(
        "기기 저장소를 읽을 수 없습니다. 데모 초기화 후 다시 시작해 주세요.",
      );
    }
  }, []);

  useEffect(() => {
    reload();
    setReady(true);
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [reload]);

  const transmit = useCallback(
    async (data: LocalSessionData) => {
      setRequests((count) => count + 1);
      setLastRequest(buildSyncRequest(data));
      return synchronize(data, fail);
    },
    [synchronize, fail],
  );

  const run = useCallback(
    async (action: () => Promise<string>) => {
      if (working.current) return;
      working.current = true;
      setBusy(true);
      setError("");
      try {
        setMessage(await action());
      } catch (caught) {
        setError(
          caught instanceof Error ? caught.message : "저장에 실패했습니다.",
        );
      } finally {
        working.current = false;
        setBusy(false);
        reload();
      }
    },
    [reload],
  );

  const retry = useCallback(
    () =>
      run(async () => {
        const result = await processSyncQueue(transmit);
        return result.failed
          ? "재전송 실패: 대기 기록을 계속 보관합니다."
          : "재전송 성공: 대기 기록을 정리했습니다.";
      }),
    [run, transmit],
  );

  useEffect(() => {
    const onOnline = () => {
      try {
        if (loadSyncQueue().pending.length) void retry();
      } catch {
        setError("전송 대기 기록을 읽지 못했습니다.");
      }
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [retry]);

  const edit = (action: () => void) => {
    try {
      action();
      setError("");
      reload();
    } catch {
      setError(
        "기기에 기록을 저장하지 못했습니다. 기존 기록은 삭제하지 않습니다.",
      );
    }
  };

  const finish = () =>
    run(async () => {
      const result = await finishSession(transmit);
      setRest({ isResting: false, restEndTime: null });
      return result === "synced"
        ? "동기화 성공: 기기의 진행 기록을 정리했습니다."
        : "동기화 실패: 종료 기록을 재전송 대기열에 보관했습니다.";
    });

  if (!ready) return <p role="status">기기에 보관한 기록을 확인하는 중…</p>;

  const position = session ? getResumePosition(session) : null;
  const editable = session?.status === "IN_PROGRESS" && !busy;
  const seconds =
    rest.isResting && rest.restEndTime
      ? Math.max(0, Math.ceil((rest.restEndTime - now) / 1000))
      : 0;

  return (
    <>
      <p className="eyebrow">LOCAL EDIT / RESTORE / BATCH SYNC</p>
      <h1>운동 기록 저장·복원</h1>
      <p className="intro">
        편집은 기기에 저장하고 종료할 때만 동기화 API를 호출합니다. 새로고침으로
        복원을 확인하고, 저장 실패 후 재전송도 시도해 보세요.
      </p>
      <div className="toolbar">
        <button
          disabled={busy || !!session || queue.pending.length > 0 || !!error}
          onClick={() =>
            edit(() => {
              saveLocalSession(createDemoSession());
              setReturnUrl("/sessions");
              setMessage(
                "가상 운동을 시작했습니다. 편집 중에는 API를 호출하지 않습니다.",
              );
            })
          }
        >
          가상 운동 시작
        </button>
        <button
          disabled={busy}
          onClick={() =>
            edit(() => {
              clearLocalSession();
              localStorage.removeItem(SYNC_QUEUE_KEY);
              setRest({ isResting: false, restEndTime: null });
              setReturnUrl(null);
              setMessage("이 데모의 로컬 기록과 전송 대기열을 초기화했습니다.");
              setLastRequest(null);
            })
          }
        >
          데모 초기화
        </button>
      </div>
      <p>
        이번 화면의 동기화 API 호출:{" "}
        <strong data-testid="sync-count">{requests}</strong>회 · 전송 대기{" "}
        {queue.pending.length}건
      </p>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      {session && (
        <>
          <p>
            복원된 기록: {session.planTitle} · {session.status}
          </p>
          <p>
            복귀 경로: {returnUrl ?? "없음"} · 휴식 남은 시간: {seconds}초
          </p>
          <div className="toolbar">
            <button
              disabled={!editable}
              onClick={() =>
                setRest({ isResting: true, restEndTime: Date.now() + 60000 })
              }
            >
              휴식 60초 시작
            </button>
            <button
              disabled={!editable}
              onClick={() =>
                edit(() =>
                  addLocalExercise(
                    createDemoExercise(session.exercises.length),
                  ),
                )
              }
            >
              운동 추가
            </button>
          </div>
          <div className="feed">
            {session.exercises
              .filter((ex) => !ex.isDeleted)
              .map((exercise) => (
                <section className="card" key={exercise.tempId}>
                  <h2>{exercise.exerciseName}</h2>
                  <small>운동 임시 ID: {exercise.tempId}</small>
                  {exercise.sets
                    .filter((set) => !set.isDeleted)
                    .map((set) => (
                      <div className="toolbar" key={set.tempId}>
                        <span>
                          {set.setOrder}세트{" "}
                          {position?.setTempId === set.tempId
                            ? "· 다음 진행 위치"
                            : ""}
                        </span>
                        <label>
                          무게{" "}
                          <input
                            aria-label={`${exercise.exerciseName} ${set.setOrder}세트 무게`}
                            type="number"
                            min="0"
                            step="0.5"
                            value={set.weight}
                            disabled={!editable}
                            onChange={(event) => {
                              const value = Number(event.target.value);
                              if (Number.isFinite(value) && value >= 0)
                                edit(() =>
                                  updateLocalSet(exercise.tempId, set.tempId, {
                                    weight: value,
                                  }),
                                );
                            }}
                          />
                        </label>
                        <label>
                          횟수{" "}
                          <input
                            aria-label={`${exercise.exerciseName} ${set.setOrder}세트 횟수`}
                            type="number"
                            min="0"
                            step="1"
                            value={set.reps}
                            disabled={!editable}
                            onChange={(event) => {
                              const value = Number(event.target.value);
                              if (Number.isInteger(value) && value >= 0)
                                edit(() =>
                                  updateLocalSet(exercise.tempId, set.tempId, {
                                    reps: value,
                                  }),
                                );
                            }}
                          />
                        </label>
                        <button
                          disabled={!editable}
                          aria-pressed={set.status === "COMPLETED"}
                          onClick={() =>
                            edit(() =>
                              updateLocalSet(exercise.tempId, set.tempId, {
                                status:
                                  set.status === "COMPLETED"
                                    ? "NOT_STARTED"
                                    : "COMPLETED",
                                completedAt:
                                  set.status === "COMPLETED"
                                    ? undefined
                                    : new Date().toISOString(),
                              }),
                            )
                          }
                        >
                          {set.setOrder}세트{" "}
                          {set.status === "COMPLETED" ? "완료 취소" : "완료"}
                        </button>
                        <button
                          disabled={!editable}
                          onClick={() =>
                            edit(() =>
                              deleteLocalSet(exercise.tempId, set.tempId),
                            )
                          }
                        >
                          {set.setOrder}세트 삭제
                        </button>
                      </div>
                    ))}
                  <div className="toolbar">
                    <button
                      disabled={!editable}
                      onClick={() =>
                        edit(() =>
                          addLocalSet(
                            exercise.tempId,
                            createDemoSet(exercise.sets.length + 1),
                          ),
                        )
                      }
                    >
                      세트 추가
                    </button>
                    <button
                      disabled={!editable}
                      onClick={() =>
                        edit(() => deleteLocalExercise(exercise.tempId))
                      }
                    >
                      {exercise.exerciseName} 삭제
                    </button>
                  </div>
                </section>
              ))}
          </div>
        </>
      )}
      <label>
        <input
          type="checkbox"
          checked={fail}
          disabled={busy}
          onChange={(event) => setFail(event.target.checked)}
        />{" "}
        동기화 API 실패 시뮬레이션
      </label>
      <div className="toolbar">
        <button
          disabled={!session || busy || queue.pending.length > 0}
          onClick={() => void finish()}
        >
          운동 종료·일괄 동기화
        </button>
        <button
          disabled={busy || queue.pending.length === 0}
          onClick={() => void retry()}
        >
          대기 기록 재전송
        </button>
      </div>
      {queue.pending.map((item) => (
        <p key={item.id}>
          보관 기록: {item.sessionData.planTitle} · 재시도 실패{" "}
          {item.retryCount}회
        </p>
      ))}
      {lastRequest && (
        <details>
          <summary>마지막 전송 본문 확인</summary>
          <pre>{JSON.stringify(lastRequest, null, 2)}</pre>
        </details>
      )}
      <aside className="note">
        API는 가상 성공·실패만 응답하며 DB에 저장하지 않습니다. 실패
        시뮬레이션을 해제한 뒤 재전송하거나 브라우저를 오프라인→온라인으로
        전환하면 대기 기록을 재시도합니다. 편집·복원 중의 다른 정적 파일 요청은
        위 API 호출 수에 포함하지 않습니다.
      </aside>
    </>
  );
}
