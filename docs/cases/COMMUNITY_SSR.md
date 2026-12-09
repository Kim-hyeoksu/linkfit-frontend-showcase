# 원본 커뮤니티의 목록·상세 SSR

원본 페이지·화면·쿼리·DTO를 직접 실행합니다. 별도의 축약 피드나 상세 화면을 유지하지 않습니다.

## 읽기 순서

1. [목록 페이지](../../src/app/community/page.tsx): 서버 인증 → 첫 페이지 조회 → 요청별 QueryClient → 하이드레이션.
2. [상세 페이지](../../src/app/community/[id]/page.tsx): 게시글과 댓글 첫 페이지의 Promise.all 병렬 조회.
3. [원본 목록](../../src/app/community/CommunityFeed.tsx): 6개 카테고리·IntersectionObserver 무한 스크롤·좋아요·작성자 메뉴.
4. [상세 화면](../../src/app/community/[id]/CommunityDetail.tsx) · [댓글 스레드](../../src/app/community/[id]/_components/CommentThreadItem.tsx): 댓글·답글·작성·삭제.
5. [원본 쿼리](../../src/entities/community/api/queries.ts) · [공유 키](../../src/entities/community/api/queryKeys.ts): 서버·클라이언트가 같은 키와 30초 staleTime 사용.
6. [서버 HTTP](../../src/shared/api/server.ts): 개인화 HTTP no-store·토큰 헤더·타임아웃.

## 초기 데이터와 공통 화면의 역할 구분

SSR 페이지는 인증과 첫 게시글·댓글 데이터를 준비하고, CommunitySession은 사용자 정보와 사용자별 클라이언트 캐시를 연결합니다. AppShell은 `/community`·`/community/[id]`에서 본문을 감싸는 공통 UI로, 역할별 하단 메뉴·매칭 모달·운동 복귀 버튼을 배치합니다. [공통 화면 구성과 확인 방법](APP_SHELL.md)을 참고합니다.

## 직접 확인

`/login`에서 가상 A·B 사용자로 접속합니다. 초기 목록과 상세·댓글은 서버 HTML에 포함되므로, 브라우저에서 같은 최초 조회를 반복하지 않습니다. 목록 하단으로 스크롤하면 다음 페이지를 조회하고, 탭을 바꾸면 카테고리별 키로 조회합니다.

상세에서 댓글을 입력하고 Enter로 등록합니다. 답글 보기·작성·삭제와 작성자 삭제 메뉴도 사용할 수 있습니다. 답글은 별도 API로 가져옵니다. 게시글 작성·수정 페이지 자체는 이번 범위 밖이므로 안내 화면으로 연결합니다. 운영 서버에 게시하지 않습니다.

[좋아요 선반영·실패 복원 확인](OPTIMISTIC_LIKE.md)은 같은 원본 화면에서 진행합니다. 별도 좋아요 데모를 만들지 않습니다.

## API 계약과 보정

가상 서버는 원본 Post·Comment DTO와 API 경로를 사용합니다. 실제 백엔드의 CommentRepository·CommentService와 대조해 댓글 조회는 최상위 댓글 페이지, 답글은 별도 배열로 제공합니다. 댓글 페이지 totalElements는 최상위 댓글 수, 게시글 commentCount는 답글을 포함한 수로 구분합니다.

이 계약에서 원본 삭제 콜백은 답글이 댓글 페이지에 함께 있다고 계산해 삭제 수량이 어긋납니다. 회귀 테스트로 재현한 뒤 공개 실행 코드 두 파일만 보정했습니다.

- `CommunityDetail.tsx`: 답글 삭제는 총 댓글 수 1건 감소, 최상위 댓글 페이지 개수 유지. 부모 댓글 삭제는 최상위 개수 1건 감소.
- `commentHelpers.ts`: 부모 댓글 삭제 시 로드하지 않은 답글도 replyCount로 계산.

원본 저장소는 수정하지 않았습니다. 실제 서버의 부모 삭제 후 집계 갱신까지 이 수정으로 해결됐다는 의미는 아닙니다. 원본 백엔드는 별도 검토가 필요하며 가상 서버는 삭제 후 남은 데이터로 집계를 계산합니다.

## 검증

- [목록 테스트](../../tests/community-feed.test.tsx): 하이드레이션 재사용·카테고리·실제 observer 콜백의 다음 페이지 요청.
- [서버 테스트](../../tests/community-detail-server.test.ts): 실제 원본 페이지의 병렬 요청 시작·응답 오류 분기.
- [상세 테스트](../../tests/community-detail.test.tsx): 최초 조회 재사용·댓글만 갱신·30초 경과·댓글/답글 삭제 수량.
- [HTTP 통합](../../tests/community-ssr.smoke.mjs): A→B→A HTML 격리·토큰 비노출·상태 코드·API 변경·작성자 권한.

동일 URL의 A·B 데이터는 캐시 격리 재현용 사용자별 가상 뷰입니다. 실제 서비스의 게시글 권한·데이터 공개 정책을 재현한 것은 아닙니다. 운영 성능 수치를 이 저장소에서 새로 측정하지 않습니다.
