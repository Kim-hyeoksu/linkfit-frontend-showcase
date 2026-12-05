// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type { ClientExercise } from "@/entities/exercise/model/types";
import { DRAG_CLICK_GUARD_MS, ReorderableExerciseItem } from "@/widgets/plan/ui/ReorderableExerciseItem";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));

// 물리 이동은 브라우저에서 검증
vi.mock("framer-motion", () => ({
  useDragControls: () => ({ start: vi.fn() }),
  Reorder: { Item: ({ children, onDragStart, onDragEnd, onClick, onPointerDownCapture, "data-testid": testId }: {
    children: ReactNode; onDragStart: () => void; onDragEnd: () => void; onClick: () => void; onPointerDownCapture: React.PointerEventHandler; "data-testid": string;
  }) => <li data-testid={testId} onDragStart={onDragStart} onDragEnd={onDragEnd} onClick={onClick} onPointerDownCapture={onPointerDownCapture}>{children}</li> },
}));

const exercise: ClientExercise = {
  sessionExerciseId: 1, exerciseId: 1, exerciseName: "스쿼트", bodyPart: "하체", orderIndex: 0,
  sets: [{ id: 10, sessionExerciseId: 1, setOrder: 1, weight: 40, reps: 10, status: "PENDING" }],
};

describe("운동 카드의 드래그 수명과 클릭 억제", () => {
  const postMessage = vi.fn();
  beforeEach(() => {
    postMessage.mockClear();
    window.ReactNativeWebView = { postMessage };
    vi.stubGlobal("PointerEvent", MouseEvent);
  });
  afterEach(() => {
    cleanup();
    delete window.ReactNativeWebView;
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const messages = () => postMessage.mock.calls.map(([raw]) => JSON.parse(raw).type);
  const mount = () => {
    const click = vi.fn();
    const toggle = vi.fn();
    const view = render(<ul><ReorderableExerciseItem exercise={exercise} isCurrent={false} onCardClick={click} onToggleSet={toggle} /></ul>);
    return { click, toggle, view, card: screen.getByTestId("original-exercise-1"), handle: screen.getByRole("button", { name: "스쿼트 순서 변경" }) };
  };

  it("핸들 포인터 접촉 시 시작 신호를 보내고 이동 없는 해제도 종료 신호 전달", () => {
    const { handle, click } = mount();
    fireEvent.pointerDown(handle, { button: 0 });
    expect(messages()).toEqual(["DRAG_START"]);
    fireEvent.pointerUp(window);
    fireEvent.click(handle);
    expect(messages()).toEqual(["DRAG_START", "DRAG_END"]);
    expect(click).not.toHaveBeenCalled();
  });

  it("실제 드래그 콜백 이후 클릭을 억제하고 가드 시간 후 일반 클릭 허용", () => {
    vi.useFakeTimers();
    const { handle, card, click } = mount();
    fireEvent.pointerDown(handle, { button: 0 });
    fireEvent.dragStart(card);
    fireEvent.dragEnd(card);
    fireEvent.click(card);
    expect(click).not.toHaveBeenCalled();
    vi.advanceTimersByTime(DRAG_CLICK_GUARD_MS);
    fireEvent.click(card);
    expect(click).toHaveBeenCalledWith(1);
    expect(messages()).toEqual(["DRAG_START", "DRAG_END"]);
  });

  it.each(["pointercancel", "blur"])("%s에서 네이티브 잠금 해제", (event) => {
    const { handle } = mount();
    fireEvent.pointerDown(handle, { button: 0 });
    fireEvent(window, new Event(event));
    expect(messages()).toEqual(["DRAG_START", "DRAG_END"]);
  });

  it("잠긴 상태로 언마운트하면 종료 신호 전달", () => {
    const { handle, view } = mount();
    fireEvent.pointerDown(handle, { button: 0 });
    view.unmount();
    expect(messages()).toEqual(["DRAG_START", "DRAG_END"]);
  });

  it("일반 클릭과 세트 완료를 구분", () => {
    const { card, click, toggle } = mount();
    fireEvent.click(card);
    expect(click).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "1세트 완료" }));
    expect(toggle).toHaveBeenCalledWith(1, 10);
    expect(click).toHaveBeenCalledTimes(1);
  });

  it("네이티브 브리지가 없는 브라우저에서도 일반 클릭 가능", () => {
    delete window.ReactNativeWebView;
    const { card, click } = mount();
    fireEvent.click(card);
    expect(click).toHaveBeenCalledWith(1);
  });
});
