"use client";

import { useEffect, useState } from "react";
import { Reorder } from "framer-motion";
import { Header } from "@/shared/ui/Header";
import type { ClientExercise } from "@/entities/exercise/model/types";
import { ReorderableExerciseItem } from "@/widgets/plan/ui/ReorderableExerciseItem";
import { useGestureScrollBridge } from "@/shared/hooks/useGestureScrollBridge";
import { postMessageToNative } from "@/shared/utils/webview-bridge";
import { applyGestureMessage, getGestureControls, INITIAL_GESTURE_STATE, parseGestureMessage } from "@/shared/webview/gesturePolicy";

const initialExercises: ClientExercise[] = ["스쿼트", "벤치프레스", "바벨 로우"].map((name, index) => ({
  sessionExerciseId: index + 1, exerciseId: index + 1, exerciseName: name,
  bodyPart: ["하체", "가슴", "등"][index], orderIndex: index,
  sets: [{ id: index + 10, sessionExerciseId: index + 1, setOrder: 1, weight: 40, reps: 10, status: "PENDING" }],
}));

export function GestureDemo() {
  const [exercises, setExercises] = useState(initialExercises);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [clicks, setClicks] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [state, setState] = useState(INITIAL_GESTURE_STATE);
  const [messages, setMessages] = useState<string[]>([]);
  const [emulating, setEmulating] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.ReactNativeWebView) {
      setReady(true);
      return;
    }
    const receiver = { postMessage: (raw: string) => {
      const message = parseGestureMessage(raw);
      if (!message) return;
      setState((previous) => applyGestureMessage(previous, message));
      setMessages((previous) => [JSON.stringify(message), ...previous].slice(0, 30));
    } };
    window.ReactNativeWebView = receiver;
    setEmulating(true);
    setReady(true);
    return () => {
      if (window.ReactNativeWebView === receiver) delete window.ReactNativeWebView;
    };
  }, []);

  useGestureScrollBridge(ready);

  useEffect(() => {
    if (!ready) return;
    postMessageToNative("MODAL_STATE", { isOpen: modalOpen });
    return () => { postMessageToNative("MODAL_STATE", { isOpen: false }); };
  }, [modalOpen, ready]);

  const controls = getGestureControls(state);
  const dragging = state.isDraggingCard;

  return <>
    <Header title="전신 스트렝스" backUrl="/" className="backdrop-blur-md bg-white/70 sticky top-0 z-50 border-b border-slate-200/50" />
    <div className="bg-[#f8fafc] min-h-screen pb-32">
      <section className="px-4 pt-4">
        <Reorder.Group axis="y" values={exercises} onReorder={setExercises} className="flex flex-col gap-4">
          {exercises.map((exercise) => <ReorderableExerciseItem
            key={exercise.sessionExerciseId}
            exercise={exercise}
            isCurrent={expanded === exercise.sessionExerciseId}
            onCardClick={(id) => {
              setClicks((value) => value + 1);
              setExpanded((value) => value === id ? null : id);
            }}
            onToggleSet={(id, setId) => setExercises((previous) => previous.map((ex) => ex.sessionExerciseId === id ? {
              ...ex, sets: ex.sets.map((set) => set.id === setId ? { ...set, status: set.status === "COMPLETED" ? "PENDING" : "COMPLETED" } : set),
            } : ex))}
          />)}
        </Reorder.Group>
      </section>
      <details className="dev-tools"><summary>구현 확인 도구 <span>메시지·제어 조건 보기</span></summary>
      <aside className="gesture-panel">
        <p data-testid="exercise-order">현재 순서: {exercises.map((ex) => ex.exerciseName).join(" → ")}</p>
        <p>카드 펼침·접힘 호출: <strong data-testid="card-click-count">{clicks}</strong>회</p>
        <button onClick={() => setModalOpen(true)}>모달 열기</button>
        <h2>{emulating ? "모의 네이티브 수신 상태" : "네이티브 연결"}</h2>
        {!ready ? <p role="status">메시지 수신부 준비 중…</p> : emulating ? <>
          <p>브라우저 모의 수신부입니다. 실제 OS 제스처를 재현하지 않습니다.</p>
          <dl>
            <dt>카드 드래그 신호</dt><dd data-testid="native-dragging">{dragging ? "활성" : "해제"}</dd>
            <dt>스크롤 위치</dt><dd data-testid="native-top">{state.isAtTop ? "최상단" : "중간"}</dd>
            <dt>모달 상태</dt><dd>{state.isModalOpen ? "열림" : "닫힘"}</dd>
            <dt>ScrollView.scrollEnabled</dt><dd data-testid="native-scroll">{String(controls.scrollEnabled)}</dd>
            <dt>새로고침 허용</dt><dd data-testid="native-refresh">{String(controls.refreshEnabled)}</dd>
          </dl>
          <div className="toolbar">
            <button disabled={!controls.refreshEnabled} onClick={() => {
              setState((previous) => ({ ...previous, refreshing: true }));
              setMessages((previous) => ["가상 새로고침 시작: 실제 페이지를 다시 읽지 않습니다.", ...previous]);
            }}>새로고침 요청 시뮬레이션</button>
            {state.refreshing && <button onClick={() => setState((previous) => ({ ...previous, refreshing: false }))}>가상 로드 완료</button>}
            <button onClick={() => window.scrollTo({ top: 0 })}>맨 위로 이동</button>
          </div>
          <details open><summary>최근 수신 메시지</summary><pre data-testid="gesture-messages">{messages.join("\n")}</pre></details>
        </> : <p>실제 ReactNativeWebView에 메시지를 전송합니다. 네이티브 상태는 앱 셸에서 확인하세요.</p>}
      </aside>
      </details>
    </div>
    {modalOpen && <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-6"><section className="bg-white rounded-3xl p-6 w-full max-w-sm" role="dialog" aria-modal="true" aria-label="제스처 확인 모달">
      <h2>모달이 열려 있습니다</h2><p>MODAL_STATE 메시지로 새로고침 제한을 전달합니다.</p>
      <button onClick={() => setModalOpen(false)}>모달 닫기</button>
    </section></div>}
    <aside className="note">웹은 브리지로 제어 조건을 전달하며 실제 ScrollView·RefreshControl 제어는 React Native의 책임입니다. 네이티브 수신 코드는 native/gesture-shell에 있습니다.</aside>
  </>;
}
