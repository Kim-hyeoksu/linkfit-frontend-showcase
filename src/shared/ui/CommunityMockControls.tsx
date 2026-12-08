"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

// 커뮤니티 재현 도구
export function CommunityMockControls() {
  const pathname = usePathname();
  if (pathname !== "/community" && !/^\/community\/\d+$/.test(pathname)) return null;
  return <details className="dev-tools" style={{ position: "fixed", bottom: 76, left: 12, right: 12, zIndex: 90, margin: "0 auto", maxWidth: 360 }}>
    <summary>좋아요 재현 설정</summary>
    <div className="dev-tools-body"><LikeResponseControls /></div>
  </details>;
}

// 가상 커뮤니티 응답 설정
function LikeResponseControls() {
  const [config, setConfig] = useState<{ failLike: boolean; likeDelayMs: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    void fetch("/api/showcase/community-controls").then(async (response) => {
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (active) setConfig(data);
    }).catch(() => { if (active) setMessage("커뮤니티 설정을 읽지 못했습니다."); });
    return () => { active = false; };
  }, []);
  if (!config) return <p role="status">{message || "좋아요 재현 설정을 불러오는 중…"}</p>;
  const update = async (values: Partial<typeof config>) => {
    if (busy) return;
    const previous = config;
    const next = { ...config, ...values };
    setConfig(next); setBusy(true);
    try {
      const response = await fetch("/api/showcase/community-controls", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) });
      if (!response.ok) throw new Error();
      setMessage(`좋아요 응답: ${next.likeDelayMs ? "1초 지연" : "지연 없음"} · ${next.failLike ? "실패" : "성공"}`);
    } catch { setConfig(previous); setMessage("좋아요 설정 변경에 실패했습니다."); }
    finally { setBusy(false); }
  };
  return <div>
    <p>좋아요의 선반영·실패 복원을 확인할 가상 응답 설정입니다. 운영 성능 측정이 아닙니다.</p>
    <label className="block"><input type="checkbox" checked={config.likeDelayMs === 1000} disabled={busy} onChange={(event) => void update({ likeDelayMs: event.target.checked ? 1000 : 0 })} /> 좋아요 응답 1초 지연</label>
    <label className="block"><input type="checkbox" checked={config.failLike} disabled={busy} onChange={(event) => void update({ failLike: event.target.checked })} /> 좋아요 실패 시뮬레이션</label>
    {message && <p role="status">{message}</p>}
  </div>;
}
