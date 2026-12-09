import Link from "next/link";
import { MockControls } from "@/shared/ui/MockControls";
import { Globe, ArrowUpRight } from "lucide-react";
import { SERVICE_LINKS } from "@/shared/config/serviceLinks";

const cases = [
  {
    number: "01",
    title: "운동 기록의 로컬 편집·복원",
    href: "/workout/plans/101",
    body: "임시 ID·삭제 표시로 기록을 편집하고 새로고침으로 복원합니다. 종료 시 일괄 전송과 실패 후 재전송을 확인합니다.",
  },
  {
    number: "02",
    title: "커뮤니티 SSR과 좋아요 낙관적 업데이트",
    href: "/login",
    body: "일반 회원 A·트레이너 B로 접속해 SSR로 준비한 첫 게시글·댓글을 확인합니다. 커뮤니티 목록·상세의 공통 화면(AppShell)이 구성하는 역할별 메뉴·매칭 모달·운동 복귀 버튼과, 좋아요 선반영·실패 복원을 살펴봅니다.",
  },
  {
    number: "03",
    title: "실패한 위젯만 다시 시도",
    href: "/async-boundary",
    body: "Suspense와 QueryErrorResetBoundary를 결합해 로딩·오류 처리를 화면의 데이터 로직에서 분리합니다.",
  },
  {
    number: "04",
    title: "차트·히트맵·애니메이션 모듈 분리",
    href: "/visualization",
    body: "원본 기록 차트와 기록 선택 후 근육 히트맵을 확인합니다. 운동 종료 시 Lottie까지 필요한 화면에서 동적으로 불러옵니다.",
  },
  {
    number: "05",
    title: "웹뷰 제스처·Live Activity 연동",
    href: "/workout/plans/101",
    body: "원본 운동 화면의 드래그와 웹·RN 메시지를 확인합니다. iOS Live Activity의 Swift·위젯 코드는 README에서 이어 읽으며 실제 표시는 기기가 필요합니다.",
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
      <div className="case-grid">
        {cases.map((item) => (
          <Link className="card" href={item.href} key={item.number}>
            <span className="eyebrow">{item.number}</span>
            <h2>{item.title}</h2>
            <p>{item.body}</p>
            <span className="action">예제 열기 →</span>
          </Link>
        ))}
      </div>
      <MockControls />
      <section className="note">
        <h2>나머지 사례는 소스로 확인할 수 있습니다</h2>
        <p>
          토큰 갱신 요청 조정과 useFunnel은 README의 읽기 순서를 따라
          살펴보세요.
        </p>
      </section>
    </>
  );
}
