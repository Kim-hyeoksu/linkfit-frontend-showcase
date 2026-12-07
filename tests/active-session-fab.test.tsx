// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { Provider } from "jotai";
import { afterEach, expect, it, vi } from "vitest";
import { ActiveSessionFABBoundary } from "@/widgets/floating/ActiveSessionFABBoundary";
import { createDemoSession } from "@/features/session-control/model/demoSession";
import { saveLocalSession } from "@/entities/session/model/localSessionStorage";

vi.mock("next/navigation", () => ({ usePathname: () => "/community", useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => { cleanup(); localStorage.clear(); });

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
