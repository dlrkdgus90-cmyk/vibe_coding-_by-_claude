-- 게시물 Soft Delete 컬럼 (글을 지워도 행은 남기고, 지운 시각만 기록합니다)
-- Supabase SQL Editor에서 한 번 실행합니다. prisma migrate / db push는 쓰지 않습니다.
-- 이 SQL을 실행한 뒤에 새 코드를 배포하세요. (컬럼이 없으면 모든 글 조회가 실패합니다)
--
-- deleted_at이 NULL이면 보이는 글, 값이 있으면 지워진(숨김) 글입니다.
-- 지워진 글은 일반 화면에서 보이지 않고, 관리자 페이지(/admin)에서만 조회됩니다.

alter table public.posts
  add column if not exists deleted_at timestamptz;

-- 보이는 글만 최신순으로 볼 때(게시판 목록) 쓰는 인덱스. 지워진 글은 인덱스에 넣지 않습니다.
create index if not exists posts_active_id_idx on public.posts (id desc) where deleted_at is null;
