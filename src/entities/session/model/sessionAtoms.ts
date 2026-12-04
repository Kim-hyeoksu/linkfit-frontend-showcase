import { atomWithStorage } from "jotai/utils";

export interface SessionState {
  isResting: boolean;
  restEndTime: number | null;
}

export const sessionStateAtom = atomWithStorage<SessionState>("showcase_session_state", {
  isResting: false,
  restEndTime: null,
});

export const sessionReturnUrlAtom = atomWithStorage<string | null>("showcase_session_return_url", null);
