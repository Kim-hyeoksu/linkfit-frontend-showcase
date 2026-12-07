// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Provider as JotaiProvider, createStore } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CommunitySession } from "@/features/auth/ui/CommunitySession";
import { AppShell } from "@/widgets/app-shell/ui/AppShell";
import { ShowcaseShell } from "@/shared/ui/ShowcaseShell";
import { ToastProvider } from "@/shared/ui/toast";
import { userState } from "@/entities/user/model/userState";
import { USER_QUERY_KEYS } from "@/entities/user/api/queries";
import type { User } from "@/entities/user/model/types";
import { setAccessToken, getAccessToken } from "@/shared/api/tokenStore";
import { api } from "@/shared/api/axios";

const nav = vi.hoisted(() => ({ pathname: "/community", params: new URLSearchParams(), push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname, useSearchParams: () => nav.params, useRouter: () => ({ push: nav.push, replace: nav.replace, back: vi.fn() }) }));
vi.mock("@/shared/api/axios", () => ({ api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }));
const trainee: User = { id: 1, name: "A", userType: "TRAINEE", gender: "MALE", birthDate: "1995-01-01", exerciseLevel: "MIDDLE" };
const trainer: User = { ...trainee, id: 2, name: "B", userType: "TRAINER" };
const clients: QueryClient[] = [];
function Probe() {
  const client = useQueryClient();
  return <p>인증된 사용자: {client.getQueryData<User>(USER_QUERY_KEYS.me())?.name}</p>;
}
function mount(user: User, previous?: User) {
  const parent = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const store = createStore();
  clients.push(parent);
  if (previous) { parent.setQueryData(USER_QUERY_KEYS.me(), previous); parent.setQueryData(["previous-user-data"], "A 비공개 캐시"); store.set(userState, previous); }
  render(<QueryClientProvider client={parent}><JotaiProvider store={store}><ToastProvider>
    <CommunitySession key={user.id} user={user}><AppShell userType={user.userType}><Probe /></AppShell></CommunitySession>
  </ToastProvider></JotaiProvider></QueryClientProvider>);
  return { parent, store };
}

beforeEach(() => {
  localStorage.clear(); nav.pathname = "/community"; nav.params = new URLSearchParams(); nav.push.mockClear(); nav.replace.mockClear();
  vi.mocked(api.get).mockReset(); vi.mocked(api.post).mockReset(); vi.mocked(api.patch).mockReset();
  vi.mocked(api.get).mockResolvedValue({ data: trainer });
  setAccessToken(null);
});
afterEach(() => { cleanup(); clients.forEach((client) => client.clear()); clients.length = 0; setAccessToken(null); });

describe("원본 CommunitySession과 AppShell 연결", () => {
  it("매칭 모달이 사용자 캐시를 재사용해 마운트 시 me 요청을 반복하지 않음", async () => {
    const { parent, store } = mount(trainer);
    await screen.findByText("인증된 사용자: B");
    await waitFor(() => expect(store.get(userState)?.id).toBe(2));
    expect(parent.getQueryData(USER_QUERY_KEYS.me())).toEqual(trainer);
    expect(api.get).not.toHaveBeenCalled();
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "회원관리" })).toBeDefined();
  });

  it("이전 사용자가 있으면 메모리 토큰과 부모 캐시를 정리한 뒤 새 사용자 화면 표시", async () => {
    setAccessToken("previous-access");
    const { parent, store } = mount(trainer, trainee);
    await screen.findByText("인증된 사용자: B");
    expect(parent.getQueryData(["previous-user-data"])).toBeUndefined();
    expect(parent.getQueryData(USER_QUERY_KEYS.me())).toEqual(trainer);
    expect(store.get(userState)).toEqual(trainer);
    expect(getAccessToken()).toBeNull();
    expect(api.get).not.toHaveBeenCalled();
  });

  it("회원에게는 트레이너 매칭 모달을 열지 않음", async () => {
    nav.params = new URLSearchParams("matchingId=1001");
    mount(trainee);
    await screen.findByText("인증된 사용자: A");
    expect(screen.queryByText("1:1 PT 매칭 신청 수락")).toBeNull();
    expect(screen.queryByRole("link", { name: "회원관리" })).toBeNull();
    expect(api.get).not.toHaveBeenCalled();
  });

  it("트레이너는 원본 모달로 매칭 수락과 회원 정보 저장을 연결", async () => {
    nav.params = new URLSearchParams("matchingId=1001");
    vi.mocked(api.post).mockResolvedValue({ data: { traineeId: 501, traineeName: "가상 회원" } });
    vi.mocked(api.patch).mockResolvedValue({ data: {} });
    mount(trainer);
    await screen.findByText("1:1 PT 매칭 신청 수락");
    expect(api.get).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "수락" }));
    await screen.findByText("회원 매칭 정보 설정");
    expect(api.post).toHaveBeenCalledWith("/api/matchings/1001/accept");
    fireEvent.change(screen.getByPlaceholderText("회원의 실제 본명을 입력하세요"), { target: { value: "데모 회원" } });
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/api/trainers/trainees/501/matching-info", { realName: "데모 회원", totalSessions: 20, remainingSessions: 20 }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/members/501"));
  });

  it("로그인 화면의 공통 셸에는 매칭 모달과 사용자 조회가 마운트되지 않음", async () => {
    nav.pathname = "/login";
    render(<QueryClientProvider client={new QueryClient()}><JotaiProvider><ToastProvider><ShowcaseShell>로그인 화면</ShowcaseShell></ToastProvider></JotaiProvider></QueryClientProvider>);
    expect(screen.getByText("로그인 화면")).toBeDefined();
    expect(screen.queryByText("1:1 PT 매칭 신청 수락")).toBeNull();
    expect(api.get).not.toHaveBeenCalled();
  });
});
