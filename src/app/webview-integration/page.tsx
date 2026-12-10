import { CASE_BLOG_LINKS } from "@/shared/config/caseBlogLinks";
import Link from "next/link";
import { SERVICE_LINKS } from "@/shared/config/serviceLinks";
import { REPOSITORY_DOCS_URL } from "@/shared/config/repositoryLinks";

const bridgeArticleUrl =
  "https://velog.io/@rlagurtn1/%EC%82%AC%EC%A7%84-%ED%95%98%EB%82%98-%EA%B3%A8%EB%9D%BC%EB%8B%AC%EB%9D%BC-%ED%96%88%EC%9D%84-%EB%BF%90%EC%9D%B8%EB%8D%B0...-%EC%9B%B9%EB%B7%B0%EC%99%80-React-Native-%EC%82%AC%EC%9D%B4%EC%97%90%EC%84%9C-%EA%B3%A0%ED%86%B5%EB%B0%9B%EB%8B%A4-%ED%86%A0%EC%8A%A4%EC%8B%9D-%EB%B8%8C%EB%A6%BF%EC%A7%80-%EB%A7%8C%EB%93%A0-%EC%8D%B0";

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
              <strong>Android 구현은 제스처 블로그에서 확인</strong> — 드래그
              시작 메시지가 도착하기 전에 새로고침 제스처가 시작될 수 있어,
              Android의 <code>ACTION_DOWN</code>에서 드래그 핸들 위의 첫 터치를
              감지해 당겨서 새로고침을 막는 과정을 설명합니다. 이 처리는
              쇼케이스 실행 범위 밖이며, Android 앱에서 확인할 수 있습니다.
            </li>
          </ul>
          <Link className="action" href="/workout/plans/101">카드 드래그 체험 →</Link>
          <a
            className="mt-4 flex w-fit text-sm font-semibold text-sky-700 hover:underline"
            href={CASE_BLOG_LINKS.webviewGestures}
            target="_blank"
            rel="noopener noreferrer"
          >
            웹뷰 제스처 블로그 읽기 <span aria-hidden="true">↗</span>
            <span className="sr-only"> (새 탭)</span>
          </a>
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
      <section className="card mt-4" aria-labelledby="bridge-article-title">
        <h2 id="bridge-article-title">관련 글 · 공통 WebView 브리지 설계</h2>
        <p className="leading-relaxed">
          사진 선택을 계기로 웹과 React Native 사이의 요청과 응답을 연결한 글입니다.
          요청 ID로 응답을 찾고, 타임아웃으로 응답 없는 요청의 대기를 끝내는 과정을 다룹니다.
          사진 선택은 글에서 설명하는 사례입니다. 이 쇼케이스의 브라우저 체험은 운동 카드 드래그입니다.
        </p>
        <a
          className="mt-4 inline-flex text-sm font-semibold text-sky-700 hover:underline"
          href={bridgeArticleUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          기술 블로그에서 읽기 <span aria-hidden="true">↗</span>
          <span className="sr-only"> (새 탭)</span>
        </a>
      </section>
    </>
  );
}
