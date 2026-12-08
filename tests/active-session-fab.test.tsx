// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { Provider, createStore } from "jotai";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ActiveSessionFAB } from "@/widgets/floating/ActiveSessionFAB";
import { sessionReturnUrlAtom } from "@/entities/session/model/sessionAtoms";
import { ActiveSessionFABBoundary } from "@/widgets/floating/ActiveSessionFABBoundary";
import { createDemoSession } from "@/features/session-control/model/demoSession";
import { saveLocalSession } from "@/entities/session/model/localSessionStorage";

const navigation = vi.hoisted(() => ({ pathname: "/community", push: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname, useRouter: () => ({ push: navigation.push }) }));
beforeEach(() => { navigation.pathname = "/community"; navigation.push.mockClear(); window.history.replaceState({}, "", "/community"); });
afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); });

it("진행 중 기록이 있어도 서버 HTML과 첫 브라우저 렌더를 일치시킨 뒤 FAB 표시", async () => {
  saveLocalSession(createDemoSession());
  const tree = <Provider><ActiveSessionFABBoundary /></Provider>;
  const html = renderToString(tree);
  expect(html).not.toContain("RUNNING");
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.appendChild(container);
  const recoverable = vi.fn();
  const root = hydrateRoot(container, tree, { onRecoverableError: recoverable });
  try {
    await act(async () => { await Promise.resolve(); });
    expect(await screen.findByRole("button", { name: /RUNNING/ })).toBeDefined();
    expect(recoverable).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});

it("손상된 로컬 기록 때문에 공통 셸 전체가 중단되지 않음", () => {
  localStorage.setItem("showcase_local_session_data", "invalid-json");
  render(<Provider><ActiveSessionFABBoundary /></Provider>);
  expect(screen.queryByRole("button", { name: /RUNNING/ })).toBeNull();
});


it.each([
  { atomUrl: "/sessions", legacyUrl: '"/legacy"', expected: "/sessions" },
  { atomUrl: null, legacyUrl: '"/workout/plans/101?mode=simple"', expected: "/workout/plans/101?mode=simple" },
  { atomUrl: null, legacyUrl: "/workout/plans/101", expected: "/workout/plans/101" },
  { atomUrl: null, legacyUrl: null, expected: "/workout/plans/101" },
])("원본 복귀 경로 우선순위: $expected", ({ atomUrl, legacyUrl, expected }) => {
  saveLocalSession(createDemoSession());
  const store = createStore();
  store.set(sessionReturnUrlAtom, atomUrl);
  if (legacyUrl !== null) localStorage.setItem("sessionReturnUrl", legacyUrl);
  render(<Provider store={store}><ActiveSessionFAB /></Provider>);
  fireEvent.click(screen.getByRole("button", { name: /RUNNING/ }));
  expect(navigation.push).toHaveBeenCalledWith(expected);
});

it("원본 세션 경로에서는 복귀 버튼을 숨김", () => {
  saveLocalSession(createDemoSession());
  navigation.pathname = "/workout/plans/101";
  window.history.replaceState({}, "", navigation.pathname);
  render(<Provider><ActiveSessionFAB /></Provider>);
  expect(screen.queryByRole("button", { name: /RUNNING/ })).toBeNull();
});

it("원본 경과 시간 갱신과 언마운트 시 타이머 정리", () => {
  vi.useFakeTimers();
  saveLocalSession({ ...createDemoSession(), startedAt: new Date(Date.now() - 60_000).toISOString() });
  const view = render(<Provider><ActiveSessionFAB /></Provider>);
  expect(screen.getByRole("button", { name: /RUNNING/ }).textContent).toContain("01:00");
  act(() => vi.advanceTimersByTime(2000));
  expect(screen.getByRole("button", { name: /RUNNING/ }).textContent).toContain("01:02");
  view.unmount();
  expect(vi.getTimerCount()).toBe(0);
});
