export interface GestureState {
  isDraggingCard: boolean;
  isAtTop: boolean;
  isModalOpen: boolean;
  refreshing: boolean;
}

export type GestureMessage =
  | { type: "DRAG_START" }
  | { type: "DRAG_END" }
  | { type: "MODAL_STATE"; isOpen: boolean }
  | { type: "SCROLL_POSITION"; isAtTop: boolean };

export const INITIAL_GESTURE_STATE: GestureState = {
  isDraggingCard: false, isAtTop: true, isModalOpen: false, refreshing: false,
};

export function parseGestureMessage(raw: string): GestureMessage | null {
  try {
    const message: unknown = JSON.parse(raw);
    if (!message || typeof message !== "object" || !("type" in message)) return null;
    if (message.type === "DRAG_START" || message.type === "DRAG_END") return { type: message.type };
    if (message.type === "MODAL_STATE" && "isOpen" in message && typeof message.isOpen === "boolean") {
      return { type: message.type, isOpen: message.isOpen };
    }
    if (message.type === "SCROLL_POSITION" && "isAtTop" in message && typeof message.isAtTop === "boolean") {
      return { type: message.type, isAtTop: message.isAtTop };
    }
  } catch { /* 비정상 메시지 무시 */ }
  return null;
}

export function applyGestureMessage(state: GestureState, message: GestureMessage): GestureState {
  switch (message.type) {
    case "DRAG_START": return { ...state, isDraggingCard: true };
    case "DRAG_END": return { ...state, isDraggingCard: false };
    case "MODAL_STATE": return { ...state, isModalOpen: message.isOpen };
    case "SCROLL_POSITION": return { ...state, isAtTop: message.isAtTop };
  }
}

export function getGestureControls(state: GestureState) {
  return {
    scrollEnabled: !state.isDraggingCard && !state.refreshing,
    refreshEnabled: !state.isDraggingCard && state.isAtTop && !state.isModalOpen && !state.refreshing,
  };
}
