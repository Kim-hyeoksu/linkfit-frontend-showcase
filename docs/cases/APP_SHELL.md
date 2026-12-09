# 커뮤니티 목록·상세 페이지의 공통 화면 구성

이 쇼케이스의 AppShell은 `/community`와 `/community/[id]`에서 사용하는 공통 화면 구성 요소입니다. 페이지별 게시글·댓글 영역을 감싸고, 역할별 하단 메뉴·트레이너 매칭 모달·진행 중인 운동으로 돌아가는 버튼을 함께 배치합니다.

## 역할 구분

| 구성 요소 | 담당 역할 |
| --- | --- |
| SSR 페이지 | 서버에서 인증과 첫 게시글·댓글 조회를 수행하고 초기 데이터 준비 |
| CommunitySession | 전달받은 사용자 정보를 클라이언트 상태에 연결하고 사용자별 QueryClient·캐시 관리 |
| AppShell | 커뮤니티 목록·상세 본문을 감싸는 공통 메뉴·모달·운동 복귀 UI 배치 |

사용자 정보 재사용과 계정 변경 시 캐시 정리는 CommunitySession의 연결을 통해 이뤄집니다. AppShell의 역할별 UI 구성과 구분해 확인합니다.

## 실행 구조

```text
Root Providers: QueryClient → Jotai → Toast
└─ CommunitySession key=user.id
   └─ AppShell userType=user.userType
      ├─ main → HydrationBoundary → 목록 또는 상세 화면
      ├─ ActiveSessionFABBoundary (공개용) → ActiveSessionFAB (원본 전체)
      ├─ BottomNavBar
      ├─ CommunityMockControls (공개용 좋아요 재현 설정)
      └─ Suspense → GlobalMatchingModal
```

커뮤니티에는 ShowcaseShell의 레이아웃·ServiceNav를 중복 적용하지 않습니다. 인증 실패 시 페이지가 AppShell을 반환하지 않으므로 매칭 모달도 마운트되지 않습니다.

## 원본을 유지한 코드

- `CommunitySession`: 사용자별 QueryClient 생성·사용자 캐시 초기화, Jotai 동기화, 사용자 변경 시 부모 캐시·메모리 토큰 정리.
- `AppShell`: children·역할별 내비게이션·Suspense 안의 매칭 모달 구성 유지. FAB 호출은 공개용 경계 이름을 명시.
- `BottomNavBar`: 사용자 역할별 항목과 활성 상태·원본 경로.
- `GlobalMatchingModal`: URL·메시지 수신, 매칭 수락·거절, 회원 정보 설정 모달 연결.
- `ConfirmModal`·Toast: 원본 UI와 동작.

CommunitySession·BottomNavBar는 원본과 import·주석을 제외한 실행 코드가 동일합니다. ActiveSessionFAB는 원본 파일 전체와 바이트 단위로 동일합니다. AppShell은 FAB 호출에 공개용 경계 이름을 명시하므로 원본 파일과 완전히 같다고 표현하지 않습니다. 매칭 관련 쿼리·API 함수는 원본 모듈에서 필요한 함수만 추출했습니다. 사용자 타입은 예제에서 쓰는 필드만 남겼습니다.

## ActiveSessionFAB 원본 전체와 실행 경계

[ActiveSessionFAB.tsx](../../src/widgets/floating/ActiveSessionFAB.tsx)는 원본의 주석·import·문자열·함수·UI를 모두 포함합니다. 원본의 `@/entities/session` import를 유지하며 [원본 session export](../../src/entities/session/index.ts)가 필요한 atom·로더를 제공합니다. 즉 파일 내용과 외부 데이터 연결을 구분합니다.

- [floating/index.ts](../../src/widgets/floating/index.ts)는 원본과 경계를 각자 이름으로 export합니다. 경계를 원본 이름으로 바꾸어 내보내지 않습니다.
- [AppShell](../../src/widgets/app-shell/ui/AppShell.tsx)에서 `<ActiveSessionFABBoundary />`를 명시적으로 호출합니다.
- [마운트 경계](../../src/widgets/floating/ActiveSessionFABBoundary.tsx)만 브라우저 마운트를 기다린 뒤 원본 FAB를 렌더링합니다.
- 원본의 복귀 atom은 원본 저장 키 `sessionReturnUrl`을 읽습니다. 원본 파일의 legacy `sessionReturnUrl` fallback과 마지막 planId fallback은 그대로 보존했습니다. 복귀 경로도 원본의 `/workout/plans/{planId}`를 사용합니다.
- [FAB 테스트](../../tests/active-session-fab.test.tsx)는 hydration, 손상된 저장소, 복귀 우선순위, 세션 경로의 숨김, 경과 시간 갱신·타이머 정리를 확인합니다.

## 인증된 사용자 정보 재사용과 캐시 관리

GlobalMatchingModal의 useGetUserMe가 CommunitySession에서 초기화한 동일한 사용자 쿼리 키를 읽습니다. 따라서 서버에서 사용자 정보를 받은 후 처음 마운트할 때 브라우저의 사용자 조회 API를 반복하지 않습니다. 매칭 수락 후의 사용자 캐시 무효화·재조회는 원본의 갱신 동작입니다.

## 공개 예제의 어댑터

- 사용자 A는 일반 회원, 사용자 B는 트레이너입니다. API는 localhost의 가상 데이터만 사용합니다.
- 가상 매칭 ID는 1001~1003, 가상 회원 ID는 501~503입니다. 상태는 모의 서버 메모리에 보관하며 서버 재시작 시 초기화됩니다.
- 매칭 모달의 공개 설정은 쇼케이스 전용이며 운동 세션 atom은 원본 저장 키를 사용합니다. 원본 FAB 안의 `sessionReturnUrl` 직접 읽기는 변경하지 않았습니다.
- 원본 FAB는 브라우저 localStorage를 초기 상태 계산에 사용합니다. 진행 중 기록이 있는 상태의 SSR 재진입에서 hydration 오류를 재현했으므로, 원본 FAB 바깥에 `ActiveSessionFABBoundary`를 두어 마운트 후 표시합니다. 로컬 저장소는 원본 `loadLocalSession`을 직접 사용합니다. 이 경계는 원본 코드에 있던 것으로 주장하지 않습니다.
- 원본 내비게이션 경로를 유지하고 운동 상세는 원본 화면으로 연결합니다. 식단·회원 관리·마이페이지는 예제 범위 밖임을 안내합니다. 회원 관리 전체를 새로 구현한 것은 아닙니다.
- 루트 Providers는 원본 SessionInitializer·SyncPromptModal을 실행하며 API만 가상 서버로 연결합니다. FCM 초기화는 제외합니다.

[원본 모달의 공개용 실행 화면](../images/app-shell-matching.png)

## 확인 방법

1. `/login`에서 ‘일반 회원 A로 열기’와 ‘트레이너 B로 열기’를 각각 선택해 하단 메뉴를 비교합니다. B에는 회원관리 메뉴가 표시됩니다.
2. CommunitySession의 사용자 정보 재사용은 최초 목록·상세 진입의 Fetch/XHR에서 `/api/users/me` 추가 호출이 없는지 확인합니다. 매칭 수락 등 변경 이후의 갱신 요청은 정상 동작입니다.
3. ‘트레이너 매칭 모달 예제’를 열어 수락 → 정보 입력 → 저장, 또는 거절을 확인합니다. 새 가상 매칭을 확인하려면 `/community?matchingId=1002` 등을 사용합니다.
4. `/workout/plans/101`에서 운동을 시작한 뒤 커뮤니티를 열면 RUNNING 버튼이 표시됩니다. 누르면 진행 화면으로 돌아갑니다.

A·B 로그인 링크는 페이지 전체를 이동합니다. 이 동작만으로 같은 화면에서 계정을 전환할 때의 캐시 정리까지 검증한 것으로 보지 않습니다. 캐시 정리는 아래 컴포넌트 테스트에서 별도로 확인합니다.

검증: `community-session.test.tsx`, `active-session-fab.test.tsx`, 프로덕션 HTTP 통합 검증과 Chrome 실제 상호작용. 매칭 모의 API를 연결한 결과이며 운영 API·네이티브 알림 전송 검증은 아닙니다.

## 운동 기록 통합 후 연결

FAB가 import하는 session 모듈은 이제 원본 localSessionStorage·sessionAtoms를 직접 export합니다. 별도 저장소 어댑터는 제거했습니다. 마운트 경계는 기존 hydration 방어만 담당합니다.
