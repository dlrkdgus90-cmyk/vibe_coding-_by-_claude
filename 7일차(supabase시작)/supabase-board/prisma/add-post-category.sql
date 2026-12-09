-- 게시물 카테고리 컬럼 (자유 / 등반)
-- Supabase SQL Editor에서 한 번 실행합니다. prisma migrate / db push는 쓰지 않습니다.
-- 이미 있는 글은 모두 '자유'가 됩니다.

alter table public.posts
  add column if not exists category text not null default '자유';

-- 허용하는 값만 저장되도록 막습니다. (앱에서도 한 번 더 검사합니다)
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'posts_category_check'
  ) then
    alter table public.posts
      add constraint posts_category_check check (category in ('자유', '등반'));
  end if;
end $$;

-- 카테고리로 거른 목록을 최신순으로 볼 때 쓰는 인덱스
create index if not exists posts_category_id_idx on public.posts (category, id desc);
