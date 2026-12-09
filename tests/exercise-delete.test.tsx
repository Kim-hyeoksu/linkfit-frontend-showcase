// @vitest-environment jsdom
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EXERCISE_QUERY_KEYS, useDeleteExercise, useGetExercises } from "@/entities/exercise/api/queries";
import { deleteExercise } from "@/entities/exercise/api/deleteExercise";
import { getExercises } from "@/entities/exercise/api/getExercises";
import type { Exercise } from "@/entities/exercise/model/types";

vi.mock("@/entities/exercise/api/deleteExercise", () => ({ deleteExercise: vi.fn() }));
vi.mock("@/entities/exercise/api/getExercises", () => ({ getExercises: vi.fn() }));

const exercises: Exercise[] = ["스쿼트", "벤치프레스", "데드리프트"].map((name, index) => ({
  id: index + 1, name, nameEn: `exercise-${index + 1}`, category: "STRENGTH",
  bodyPart: "legs", equipment: "바벨", description: "가상 운동", createdAt: "2026-01-01",
}));
const clients: QueryClient[] = [];

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  clients.push(client);
  client.setQueryData(EXERCISE_QUERY_KEYS.list(), exercises);
  client.setQueryData(EXERCISE_QUERY_KEYS.detail(2), exercises[1]);
  const view = renderHook(() => ({ list: useGetExercises(), deletion: useDeleteExercise() }), {
    wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  return { ...view, client };
}

beforeEach(() => vi.resetAllMocks());
afterEach(() => { cleanup(); clients.splice(0).forEach((client) => client.clear()); });

describe("원본 운동 삭제의 낙관적 업데이트", () => {
  it("삭제 응답 전에 대상만 제거하고, 성공 후 목록을 재조회해 서버 결과 반영", async () => {
    const deletion = deferred<void>();
    const refresh = deferred<Exercise[]>();
    vi.mocked(deleteExercise).mockReturnValue(deletion.promise);
    vi.mocked(getExercises).mockReturnValue(refresh.promise);
    const { result, client } = mount();
    expect(result.current.list.data).toEqual(exercises);
    expect(getExercises).not.toHaveBeenCalled();

    act(() => result.current.deletion.mutate(2));
    await waitFor(() => expect(result.current.list.data?.map((exercise) => exercise.id)).toEqual([1, 3]));
    expect(result.current.deletion.isPending).toBe(true);
    expect(deleteExercise).toHaveBeenCalledExactlyOnceWith(2);
    expect(getExercises).not.toHaveBeenCalled();
    expect(client.getQueryData(EXERCISE_QUERY_KEYS.detail(2))).toEqual(exercises[1]);

    await act(async () => deletion.resolve());
    await waitFor(() => expect(getExercises).toHaveBeenCalledTimes(1));
    expect(client.getQueryState(EXERCISE_QUERY_KEYS.list())?.isInvalidated).toBe(true);
    expect(client.getQueryState(EXERCISE_QUERY_KEYS.detail(2))?.isInvalidated).toBe(false);
    const serverList = [{ ...exercises[0], description: "재조회된 서버 값" }, exercises[2]];
    await act(async () => refresh.resolve(serverList));
    await waitFor(() => expect(result.current.list.data).toEqual(serverList));
    await waitFor(() => expect(result.current.deletion.isSuccess).toBe(true));
    expect(client.getQueryState(EXERCISE_QUERY_KEYS.list())?.isInvalidated).toBe(false);
  });

  it("실패 전 선반영을 확인하고, 실패 시 순서·값 복원 후 목록 재조회", async () => {
    const deletion = deferred<void>();
    const refresh = deferred<Exercise[]>();
    const failure = new Error("삭제 실패");
    vi.mocked(deleteExercise).mockReturnValue(deletion.promise);
    vi.mocked(getExercises).mockReturnValue(refresh.promise);
    const { result, client } = mount();

    act(() => result.current.deletion.mutate(2));
    await waitFor(() => expect(result.current.list.data).toEqual([exercises[0], exercises[2]]));
    expect(result.current.deletion.isPending).toBe(true);
    expect(getExercises).not.toHaveBeenCalled();

    await act(async () => deletion.reject(failure));
    await waitFor(() => expect(getExercises).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.list.data).toEqual(exercises));
    expect(client.getQueryData(EXERCISE_QUERY_KEYS.list())).toEqual(exercises);
    expect(client.getQueryState(EXERCISE_QUERY_KEYS.list())?.isInvalidated).toBe(true);
    expect(client.getQueryState(EXERCISE_QUERY_KEYS.detail(2))?.isInvalidated).toBe(false);
    await waitFor(() => expect(result.current.deletion.isError).toBe(true));
    expect(result.current.deletion.error).toBe(failure);

    const serverList = exercises.map((exercise) => ({ ...exercise, description: "서버 재조회 완료" }));
    await act(async () => refresh.resolve(serverList));
    await waitFor(() => expect(result.current.list.data).toEqual(serverList));
    expect(client.getQueryState(EXERCISE_QUERY_KEYS.list())?.isInvalidated).toBe(false);
  });
});
