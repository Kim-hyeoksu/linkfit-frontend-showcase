import Link from "next/link";
import { MockControls } from "@/shared/ui/MockControls";
import { Globe, ArrowUpRight } from "lucide-react";
import { SERVICE_LINKS } from "@/shared/config/serviceLinks";

const cases = [
  {
    number: "01",
    blogHref: null,
    title: "운동 기록의 로컬 저장·복원과 일괄 동기화",
    href: "/workout/plans/101",
    body: "임시 ID·삭제 표시로 기록을 편집하고 새로고침으로 복원합니다. 종료 시 일괄 전송과 실패 후 재전송을 확인합니다.",
  },
  {
    number: "02",
    blogHref: "https://example.com/linkfit/webview-live-activity",
    title: "웹뷰 상호작용과 상태 연동",
    href: "/workout/plans/101",
    body: "원본 운동 화면에서 카드 드래그·클릭 억제를 확인합니다. 웹·RN 브리지와 iOS Live Activity의 Swift·위젯 코드는 README에서 이어 읽으며, 네이티브 제스처와 잠금 화면 표시는 기기가 필요합니다.",
  },
  {
    number: "03",
    blogHref: "https://example.com/linkfit/optimistic-update",
    title: "좋아요·삭제의 낙관적 업데이트",
    href: "/optimistic-update",
    body: "커뮤니티의 좋아요 재현 설정에서 응답을 지연하거나 실패시켜 하트 선반영과 복원을 확인합니다. 신체 기록 삭제 예제에서도 응답 전 목록 반영과 실패 후 복원을 확인할 수 있으며, 운동 삭제는 원본 운동 목록과 자동 테스트에서 살펴볼 수 있습니다.",
  },
  {
    number: "04",
    blogHref: "https://example.com/linkfit/community-ssr",
    title: "커뮤니티 목록·상세 SSR과 Hydration",
    href: "/login",
    body: "일반 회원 A·트레이너 B로 접속해 서버에서 준비한 첫 게시글·댓글과 초기 데이터 재사용을 확인합니다. 커뮤니티 공통 화면(AppShell)의 역할별 메뉴·매칭 모달·운동 복귀 버튼도 살펴봅니다.",
  },
  {
    number: "05",
    blogHref: "https://example.com/linkfit/visualization",
    title: "시각화 모듈 분리와 초기 리소스 개선",
    href: "/visualization",
    body: "원본 기록 차트와 기록 선택 후 근육 히트맵을 확인합니다. 운동 종료 시 Lottie까지 필요한 화면에서 동적으로 불러옵니다. 기존 성능 측정 자료는 포트폴리오의 기술 블로그에 정리돼 있습니다.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="showcase-hero">
        <p className="eyebrow">LINKFIT · FRONTEND SHOWCASE</p>
        <h1>
          운동을 기록하는 서비스,
          <br />그 안의 코드를 살펴보세요.
        </h1>
        <p className="intro">
          운동 기록·루틴 관리와 피트니스 커뮤니티를 제공하는 링크핏입니다. 실제
          웹·앱을 이용하거나, 아래 공개 예제로 구현을 확인할 수 있습니다.
        </p>
        <div className="store-badges" aria-label="실제 링크핏 앱 다운로드">
          <a
            className="app-store-badge"
            href={SERVICE_LINKS.appStore}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="App Store에서 링크핏 다운로드 (새 탭)"
          >
            <img
              src="/badges/app-store-ko.svg"
              alt="App Store에서 다운로드"
              width="171"
              height="66"
            />
          </a>
          <a
            className="google-play-badge"
            href={SERVICE_LINKS.googlePlay}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Google Play에서 링크핏 다운로드 (새 탭)"
          >
            <img
              src="/badges/google-play-ko.png"
              alt="Google Play에서 다운로드"
              width="171"
              height="66"
            />
          </a>
        </div>
        <a
          className="live-web-link"
          href={SERVICE_LINKS.web}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Globe size={16} aria-hidden="true" />
          운영 웹에서 링크핏 이용하기
          <ArrowUpRight size={15} aria-hidden="true" />
          <span className="sr-only"> (새 탭)</span>
        </a>
      </section>
      <section className="showcase-info demo-introduction">
        <h2>로그인 없이 구현 살펴보기</h2>
        <p>
          아래는 가상 데이터로 실행하는 공개 예제입니다. 운영 서비스와 분리돼
          있으며, 실제 계정이나 앱 설치 없이 살펴볼 수 있습니다.
        </p>
      </section>
      <section aria-labelledby="portfolio-cases-title">
        <h2 id="portfolio-cases-title">포트폴리오 주요 사례</h2>
        <p className="intro">
          포트폴리오의 링크핏 사례 순서대로 화면과 구현을 확인합니다.
        </p>
        <div className="case-grid">
          {cases.map((item) => (
            <article className="card" key={item.number}>
              <span className="eyebrow">{item.number}</span>
              <h3 className="my-3 text-lg font-bold">{item.title}</h3>
              <p>{item.body}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
                <Link className="text-sky-700 hover:underline" href={item.href}>
                  예제 열기 <span aria-hidden="true">→</span>
                </Link>
                {item.blogHref && (
                  <a
                    className="inline-flex items-center gap-1 text-slate-700 hover:underline"
                    href={item.blogHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    기술 블로그
                    <ArrowUpRight size={14} aria-hidden="true" />
                    <span className="sr-only"> ({item.title}, 새 탭)</span>
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
      <MockControls />
      <section aria-labelledby="extra-cases-title" className="mt-6">
        <h2 id="extra-cases-title">추가 사례</h2>
        <p className="intro">
          포트폴리오의 주요 5개 사례 외에 살펴볼 수 있는 공통 구현입니다.
        </p>
        <Link className="card" href="/async-boundary">
          <h3 className="my-3 text-lg font-bold">실패한 위젯만 다시 시도</h3>
          <p>
            페이지 안의 데이터 표시 영역마다 로딩·오류 경계를 나누고, 다른
            영역은 유지한 채 실패한 영역을 재시도합니다. 여기서 위젯은 iOS Live
            Activity와 다른 웹 화면 구성 요소입니다.
          </p>
          <span className="action">추가 예제 열기 →</span>
        </Link>
        <p className="note">
          토큰 갱신 요청 조정과 useFunnel은 README의 추가 사례에서 코드를 확인할
          수 있습니다.
        </p>
      </section>
    </>
  );
}
