export default function LoginPage() {
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">COMMUNITY SSR / APPSHELL</p>
        <h1>역할을 선택하고 구현을 살펴보세요</h1>
        <p className="intro">
          실제 계정 없이 가상 사용자로 접속합니다. 로그인 후 커뮤니티에서
          사용자별 초기 데이터와 역할에 따른 공통 화면을 확인할 수 있습니다.
        </p>
      </header>

      <section aria-labelledby="login-users-title">
        <h2 id="login-users-title" className="text-base font-bold">1. 가상 사용자 선택</h2>
        <div className="toolbar">
          <a className="button" href="/demo/login?user=alice">일반 회원 A로 열기</a>
          <a className="button secondary" href="/demo/login?user=bob">트레이너 B로 열기</a>
        </div>
        <p className="text-sm leading-relaxed text-slate-600">
          A는 일반 회원용 메뉴, B는 회원관리 메뉴가 있는 트레이너용 화면을 제공합니다.
          비교하려면 이 페이지로 돌아와 다른 역할을 선택하세요.
        </p>
      </section>

      <section aria-labelledby="ssr-guide-title" className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 id="ssr-guide-title" className="text-base font-bold">SSR: 첫 화면에 데이터를 준비하는 방식</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          서버에서 인증과 첫 게시글·댓글 조회를 마친 뒤 화면을 내려줍니다.
          브라우저는 이 데이터를 이어받아 좋아요·댓글·다음 페이지 조회를 처리합니다.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
          <li>A와 B로 각각 열면 첫 게시글에 ‘A의 가상 운동 기록’ 또는 ‘B의 가상 운동 기록’이 표시됩니다.</li>
          <li>페이지 소스에서 해당 본문을 검색하면 서버 HTML에 포함된 내용을 확인할 수 있습니다.</li>
          <li>개발자 도구의 Network → Fetch/XHR에서 최초 목록·본문·댓글 조회가 브라우저에서 중복 실행되지 않는지 확인하세요.</li>
        </ul>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          사용자별 게시글은 데이터 격리를 구분하기 위한 가상 예시입니다.
          A·B 버튼은 페이지 전체를 이동하므로, 같은 화면에서 계정을 바꿀 때의 캐시 정리는 별도 자동 테스트로 검증합니다.
        </p>
      </section>

      <section aria-labelledby="shell-guide-title" className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 id="shell-guide-title" className="text-base font-bold">커뮤니티 목록·상세 페이지의 공통 화면 구성</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          커뮤니티 목록과 상세 페이지에서 본문 바깥의 공통 UI를 구성하는 AppShell입니다.
          페이지별 게시글·댓글 영역을 감싸고, 사용자 역할에 따른 하단 메뉴,
          트레이너 매칭 모달, 진행 중인 운동으로 돌아가는 버튼을 함께 배치합니다.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
          <li><strong>역할별 하단 메뉴:</strong> A와 B의 메뉴를 비교하세요. B에는 회원관리가 표시됩니다.</li>
          <li><strong>매칭 모달:</strong> 아래 예제에서 신청 수락 → 회원 정보 입력 → 저장, 또는 거절을 확인하세요.</li>
          <li><strong>운동 복귀:</strong> 운동 화면에서 운동 시작 → 커뮤니티로 이동 → RUNNING 버튼을 누르면 진행 중인 운동으로 돌아갑니다.</li>
        </ul>
        <div className="toolbar">
          <a className="button secondary" href="/demo/login?user=bob&matchingId=1001">트레이너 매칭 모달 예제</a>
          <a className="button secondary" href="/workout/plans/101">운동 시작 화면</a>
        </div>
        <p className="text-xs leading-relaxed text-slate-500">
          식단·회원관리·마이페이지 전체는 수록 범위 밖이며 안내 화면으로 연결됩니다.
          커뮤니티의 좋아요 지연·실패 설정은 공개 예제용 도구입니다.
        </p>
      </section>

      <section aria-labelledby="session-guide-title" className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 id="session-guide-title" className="text-base font-bold">인증된 사용자 정보와 캐시 연결</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          SSR은 서버에서 인증과 첫 데이터를 준비하고, CommunitySession은 전달받은 사용자 정보를
          클라이언트 상태에 연결하며 사용자별 캐시를 관리합니다.
          AppShell은 이 정보를 바탕으로 공통 UI를 구성합니다.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          매칭 모달도 서버에서 전달한 사용자 정보를 재사용합니다.
          최초 진입의 Network → Fetch/XHR에서 /api/users/me를 추가 호출하지 않는지 확인하세요.
          매칭 수락 등 변경 이후의 갱신 요청은 정상 동작입니다.
        </p>
      </section>

      <section aria-labelledby="body-metrics-demo-title">
        <h2 id="body-metrics-demo-title">신체 기록 삭제 예제</h2>
        <p className="text-sm text-slate-600">
          일반 회원 A의 가상 기록으로 삭제 선반영과 실패 후 복원을 확인합니다.
        </p>
        <div className="toolbar">
          <a className="button secondary" href="/demo/login?user=alice&amp;example=body-metrics">
            일반 회원 A로 신체 기록 열기
          </a>
        </div>
      </section>

      <section aria-labelledby="login-errors-title">
        <h2 id="login-errors-title" className="text-base font-bold">추가 확인: 접속할 수 없는 경우</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">프로필 미완성은 온보딩으로, 인증 만료는 로그인으로 이동합니다. 백엔드 장애는 오류 안내를 표시합니다.</p>
        <div className="toolbar">
          <a href="/demo/login?user=incomplete">프로필 미완성</a>
          <a href="/demo/login?user=expired">만료된 인증</a>
          <a href="/demo/login?user=outage">백엔드 장애</a>
        </div>
      </section>
    </div>
  );
}
