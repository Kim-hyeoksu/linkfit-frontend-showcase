"use client";

import { useEffect, useState } from "react";

// 가상 서버 설정
export function MockControls() {
  const [fail, setFail] = useState(false);
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void fetch("/api/showcase/controls").then((res) => res.json()).then((data) => { setFail(data.failSessionSync); setReady(true); }).catch(() => setMessage("가상 서버 설정을 읽지 못했습니다.")); }, []);
  return <details className="dev-tools">
    <summary>가상 서버 설정</summary>
    <div className="dev-tools-body">
      <p>화면·훅은 원본을 사용합니다. 이 설정은 가상 서버의 세션 저장 응답만 변경합니다. 설정한 가상 사용자별로 적용됩니다.</p>
      <label><input type="checkbox" checked={fail} disabled={!ready || busy} onChange={async (event) => {
        const value = event.target.checked;
        setBusy(true);
        setFail(value);
        try {
          const response = await fetch("/api/showcase/controls", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ failSessionSync: value }) });
          if (!response.ok) throw new Error();
          setFail(value); setMessage(value ? "세션 저장 API가 503을 응답합니다." : "세션 저장 API가 정상 응답합니다.");
        } catch { setFail(!value); setMessage("설정 변경에 실패했습니다."); }
        finally { setBusy(false); }
      }} /> 세션 저장 실패 시뮬레이션</label>
      {message && <p role="status">{message}</p>}
    </div>
  </details>;
}
