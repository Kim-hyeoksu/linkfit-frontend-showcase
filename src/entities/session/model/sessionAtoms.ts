import { atomWithStorage } from "jotai/utils";

// UI 전용 상태만 관리 (세션 데이터는 local_session_data 사용)
export interface SessionState {
  isResting: boolean;
  restEndTime: number | null; // ⏳ 휴식이 끝나는 절대 시각 (Timestamp)
}

// 1. 현재 세트 진행 상태 (휴식 종료 시각 포함)
export const sessionStateAtom = atomWithStorage<SessionState>("sessionState", {
  isResting: false,
  restEndTime: null,
});

// 2. 운동 종료 후 돌아갈 URL
export const sessionReturnUrlAtom = atomWithStorage<string | null>(
  "sessionReturnUrl",
  null,
);
