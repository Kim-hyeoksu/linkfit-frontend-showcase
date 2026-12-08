"use client";
import { useEffect, useState } from "react";

/**
 * 네트워크 온라인 상태 체크
 */
export const useNetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return isOnline;
};

/**
 * 네트워크가 온라인 상태가 되면 콜백 실행
 */
export const useOnlineCallback = (callback: () => void) => {
  useEffect(() => {
    const handleOnline = () => {
      callback();
    };

    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("online", handleOnline);
    };
  }, [callback]);
};
