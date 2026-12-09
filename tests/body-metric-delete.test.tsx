// @vitest-environment jsdom
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { api } from "@/shared/api/axios";
import { USER_QUERY_KEYS, useDeleteBodyMetric } from "@/entities/user/api/queries";
import type { BodyMetric } from "@/entities/user/model/types";

vi.mock("@/shared/api/axios", () => ({ api: { delete: vi.fn() } }));

const records: BodyMetric[] = [1, 2, 3].map((id) => ({
  id, measuredDate: `2026-01-0${id}`, height: 175, weight: 70 + id,
  skeletalMuscleMass: 33, bodyFatPercentage: 18, activityLevel: "MODERATELY_ACTIVE",
}));
const listKey = USER_QUERY_KEYS.bodyMetrics();
const latestKey = USER_QUERY_KEYS.latestBodyMetric();
const summaryKey = ["dashboard", "summary"];

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

it.each(["success", "failure"] as const)(
  "삭제 응답 전 대상만 숨기고 결과에 따라 목록을 정리 (%s)",
  async (outcome) => {
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    client.setQueryData(listKey, records);
    client.setQueryData(latestKey, records[0]);
    client.setQueryData(summaryKey, { weight: records[0].weight });
    const wrapper = ({ children }: { children: ReactNode }) =>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>;

    let finish!: () => void;
    let fail!: (reason: Error) => void;
    const response = new Promise<void>((resolve, reject) => { finish = resolve; fail = reject; });
    vi.mocked(api.delete).mockImplementation(() => response);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { result, unmount } = renderHook(() => useDeleteBodyMetric(), { wrapper });

    try {
      act(() => result.current.mutate(1));
      await waitFor(() => {
        expect(api.delete).toHaveBeenCalledExactlyOnceWith("/api/users/me/body-metrics/1");
        expect(result.current.isPending).toBe(true);
        expect(client.getQueryData(listKey)).toEqual(records.slice(1));
      });
      expect(client.getQueryData(latestKey)).toEqual(records[0]);

      await act(async () => {
        if (outcome === "failure") fail(new Error("503"));
        else finish();
      });
      await waitFor(() => {
        expect(result.current.status).toBe(outcome === "failure" ? "error" : "success");
      });
      expect(client.getQueryData(listKey)).toEqual(outcome === "failure" ? records : records.slice(1));
      for (const key of [listKey, latestKey, summaryKey]) {
        expect(client.getQueryState(key)?.isInvalidated).toBe(true);
      }
    } finally {
      finish();
      unmount();
      client.clear();
    }
  },
);
