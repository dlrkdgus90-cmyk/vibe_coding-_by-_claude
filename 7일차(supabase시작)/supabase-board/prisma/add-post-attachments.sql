-- 게시물 첨부파일 테이블 (Vercel Blob에 올린 파일의 정보를 저장합니다)
-- Supabase SQL Editor에서 한 번 실행합니다. prisma migrate / db push는 쓰지 않습니다.

create table if not exists public.post_attachments (
  id           bigint generated always as identity primary key,
  post_id      bigint not null references public.posts (id) on delete cascade,
  url          text not null,
  pathname     text not null,
  name         text not null,
  content_type text not null,
  size         integer not null check (size >= 0),
  created_at   timestamptz not null default now()
);

create index if not exists post_attachments_post_id_idx on public.post_attachments (post_id);

-- 브라우저용 공개 키로는 읽고 쓸 수 없게 RLS만 켜고 정책은 만들지 않습니다.
-- (앱은 서버에서 Prisma로만 접근합니다)
alter table public.post_attachments enable row level security;
