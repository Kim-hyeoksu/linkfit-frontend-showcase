import { CASE_BLOG_LINKS } from "@/shared/config/caseBlogLinks";
import Link from "next/link";

const examples = [
  {
    title: "커뮤니티 좋아요",
    description: "일반 회원 A로 커뮤니티를 엽니다. 하단의 ‘좋아요 재현 설정’에서 1초 지연과 실패 시뮬레이션을 켜고 하트를 눌러 보세요. 하트가 먼저 바뀌고 실패 응답이 오면 이전 상태로 돌아갑니다.",
    href: "/demo/login?user=alice",
    label: "좋아요 예제 열기",
  },
  {
    title: "운동 종목 삭제",
    description: "운동 종목 관리에서 직접 추가한 운동을 왼쪽으로 밀어 삭제하세요. 삭제 요청이 끝나기 전에 목록에 반영됩니다. 실패 후 복원은 저장소의 운동 삭제 테스트에서 확인할 수 있습니다.",
    href: "/exercises/history",
    label: "운동 종목 열기",
  },
  {
    title: "신체 기록 삭제",
    description: "일반 회원 A의 신체 기록에서 항목을 왼쪽으로 밀고 삭제를 확인하세요. 2026-01-08 기록은 먼저 사라졌다가 실패 응답 후 복원됩니다. 다른 기록은 삭제에 성공합니다.",
    href: "/demo/login?user=alice&example=body-metrics",
    label: "신체 기록 열기",
  },
];

export default function OptimisticUpdatePage() {
  return (
    <>
      <h1>좋아요·삭제의 낙관적 업데이트</h1>
      <p className="intro">
        서버 응답을 기다리는 동안 먼저 화면을 바꾸고, 요청이 실패하면 이전 상태로
        되돌리는 동작을 살펴보세요.
      </p>
      <a
        className="mb-4 inline-flex text-sm font-semibold text-sky-700 hover:underline"
        href={CASE_BLOG_LINKS.optimisticUpdate}
        target="_blank"
        rel="noopener noreferrer"
      >
        낙관적 업데이트 블로그 읽기 <span aria-hidden="true">↗</span>
        <span className="sr-only"> (새 탭)</span>
      </a>
      <div className="case-grid">
        {examples.map((example) => (
          <section className="card" key={example.href}>
            <h2>{example.title}</h2>
            <p className="leading-relaxed">{example.description}</p>
            {example.href.startsWith("/demo/login") ? (
              <a className="action" href={example.href}>{example.label} →</a>
            ) : (
              <Link className="action" href={example.href}>{example.label} →</Link>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
