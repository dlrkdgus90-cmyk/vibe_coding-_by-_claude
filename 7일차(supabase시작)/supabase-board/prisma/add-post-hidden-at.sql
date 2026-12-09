-- 게시물 숨김 컬럼 (관리자가 글을 숨기면 게시판에서 보이지 않고, 숨김을 풀면 다시 보입니다)
-- Supabase SQL Editor에서 한 번 실행합니다. prisma migrate / db push는 쓰지 않습니다.
-- 이 SQL을 실행한 뒤에 새 코드를 배포하세요. (컬럼이 없으면 모든 글 조회가 실패합니다)
--
-- hidden_at이 NULL이면 공개 글, 값이 있으면 관리자가 숨긴 글입니다.
-- deleted_at(삭제)과는 별개입니다. 숨긴 글은 관리자 페이지(/admin)에서 숨김을 풀어 복구할 수 있습니다.

alter table public.posts
  add column if not exists hidden_at timestamptz;
