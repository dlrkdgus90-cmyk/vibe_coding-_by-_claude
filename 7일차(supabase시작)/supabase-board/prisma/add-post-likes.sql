-- 게시물 좋아요 테이블 2개
-- Supabase SQL Editor에서 한 번 실행합니다. prisma migrate / db push는 쓰지 않습니다.
-- 이 SQL을 실행한 뒤에 새 코드를 배포하세요. (테이블이 없으면 목록·상세 조회가 실패합니다)
--
-- post_likes        : 지금 눌려 있는 좋아요만 담습니다. 취소하면 지웁니다. (화면의 개수·내가 눌렀는지)
-- post_like_events  : 누르고 취소한 기록을 쌓기만 합니다. 고치거나 지울 수 없습니다. (나중에 분석용)
--
-- 앱은 한 트랜잭션에서 post_likes를 먼저 바꾸고, 실제로 바뀌었을 때만 post_like_events에 한 줄을 남깁니다.
-- 그래서 버튼을 빠르게 두 번 눌러도 기록은 like / unlike가 번갈아 쌓입니다.

-- 1) 지금 상태: 같은 글 + 같은 회원 조합은 한 번만 있을 수 있습니다. (두 칸을 합친 기본 키)
create table if not exists public.post_likes (
  post_id    bigint not null references public.posts (id) on delete cascade,
  member_id  bigint not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, member_id)
);

create index if not exists post_likes_member_id_idx on public.post_likes (member_id);

-- 2) 기록: 같은 사람이 좋아요 → 취소 → 좋아요를 하면 3줄이 쌓여야 하므로 unique 제약이 없습니다.
--    기록이 지워지지 않도록 글·회원이 지워져도 함께 지우지(cascade) 않습니다.
--    (그래서 기록이 있는 글·회원은 DB에서 바로 지울 수 없습니다. 글은 Soft Delete라 영향이 없습니다)
create table if not exists public.post_like_events (
  id         bigint generated always as identity primary key,
  post_id    bigint not null references public.posts (id),
  member_id  bigint not null references public.members (id),
  action     text not null check (action in ('like', 'unlike')),
  created_at timestamptz not null default now()
);

create index if not exists post_like_events_post_id_idx on public.post_like_events (post_id, created_at);
create index if not exists post_like_events_member_id_idx on public.post_like_events (member_id, created_at);

-- 기록 테이블은 추가(INSERT)만 됩니다. 수정·삭제·비우기를 시도하면 오류가 납니다.
create or replace function public.reject_post_like_event_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'post_like_events는 추가만 할 수 있습니다. (%는 허용되지 않습니다)', tg_op;
end;
$$;

drop trigger if exists post_like_events_append_only on public.post_like_events;
create trigger post_like_events_append_only
  before update or delete on public.post_like_events
  for each row execute function public.reject_post_like_event_change();

drop trigger if exists post_like_events_no_truncate on public.post_like_events;
create trigger post_like_events_no_truncate
  before truncate on public.post_like_events
  for each statement execute function public.reject_post_like_event_change();

-- 브라우저용 공개 키로는 읽고 쓸 수 없게 RLS만 켜고 정책은 만들지 않습니다.
-- (앱은 서버에서 Prisma로만 접근합니다)
alter table public.post_likes enable row level security;
alter table public.post_like_events enable row level security;
