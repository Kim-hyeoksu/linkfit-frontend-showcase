"use client";

import { useEffect } from "react";
import { postMessageToNative } from "@/shared/utils/webview-bridge";

/**
 * 온보딩, 플랜 상세 등 당겨서 새로고침(Pull-to-Refresh)을 아예 100% 전면 차단해야 하는 페이지 전용 커스텀 훅
 */
export const useDisablePullToRefresh = () => {
  useEffect(() => {
    // 1) 모달 오픈 상태 전송으로 RefreshControl 차단
    postMessageToNative("MODAL_STATE", { isOpen: true });
    // 2) 스크롤 위치 isAtTop: false 고정 전송으로 최상단에서도 새로고침 100% 완전 무력화
    postMessageToNative("SCROLL_POSITION", { isAtTop: false });

    return () => {
      postMessageToNative("MODAL_STATE", { isOpen: false });
      postMessageToNative("SCROLL_POSITION", { isAtTop: true });
    };
  }, []);
};
