import Link from "next/link";
import { SERVICE_LINKS } from "@/shared/config/serviceLinks";
import { REPOSITORY_DOCS_URL } from "@/shared/config/repositoryLinks";

export default function WebViewIntegrationPage() {
  return (
    <>
      <h1>웹뷰 상호작용과 상태 연동</h1>
      <p className="intro">
        운동 카드 조작이 앱의 스크롤과 어떻게 맞물리는지, 운동 상태가 iPhone 잠금
        화면까지 어떻게 전달되는지 확인합니다.
      </p>
      <div className="case-grid">
        <section className="card">
          <h2>웹뷰 제스처</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
            <li>
              <strong>브라우저에서 확인</strong> — 운동 화면에서 ‘수정’을 누르고
              접힌 카드의 핸들을 끌어 순서를 바꿉니다. 드래그를 끝냈을 때 카드가
              의도치 않게 펼쳐지지 않는지 확인하세요.
            </li>
            <li>
              <strong>앱에서 확인</strong> — 웹의 드래그 시작·종료 메시지에 따라
              앱 스크롤과 당겨서 새로고침이 어떻게 제어되는지 확인합니다.
              모달이나 바텀시트를 열고 닫을 때도 동작을 비교해 보세요.
            </li>
          </ul>
          <Link className="action" href="/workout/plans/101">카드 드래그 체험 →</Link>
          <a className="action" href={`${REPOSITORY_DOCS_URL}/docs/cases/WEBVIEW_GESTURES.md`}>
            제스처 코드·검증 문서 →
          </a>
        </section>
        <section className="card">
          <h2>iOS Live Activity</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
            <li>
              <strong>코드에서 확인</strong> — 운동의 진행률과 휴식 종료 시각이
              웹에서 React Native를 거쳐 Swift 위젯으로 전달되고, 위젯의 완료·건너뛰기
              액션이 딥링크를 통해 운동 화면으로 돌아옵니다.
            </li>
            <li>
              <strong>iPhone에서 확인</strong> — Live Activities가 허용된 상태에서
              운동을 시작한 뒤 잠금 화면의 진행 상태·휴식 카운트다운을 확인하세요.
              지원 기기에서는 Dynamic Island도 확인할 수 있습니다. 위젯에서 완료 또는
              건너뛰기를 누른 뒤 앱으로 돌아와 세트·휴식 상태를 확인합니다.
            </li>
          </ul>
          <a className="action" href={SERVICE_LINKS.appStore}>App Store에서 링크핏 열기 →</a>
          <a className="action" href={`${REPOSITORY_DOCS_URL}/docs/cases/LIVE_ACTIVITY.md`}>
            Live Activity 코드·검증 문서 →
          </a>
        </section>
      </div>
    </>
  );
}
