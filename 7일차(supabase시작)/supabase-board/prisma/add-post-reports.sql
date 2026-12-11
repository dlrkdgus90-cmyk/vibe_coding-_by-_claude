-- 게시물 신고 테이블 + 숨김 기록(히스토리) 테이블
-- Supabase SQL Editor에서 한 번 실행합니다. prisma migrate / db push는 쓰지 않습니다.
-- 이 SQL을 실행한 뒤에 새 코드를 배포하세요. (테이블이 없으면 상세 화면·관리자 화면 조회가 실패합니다)
--
-- post_reports     : 회원이 남의 공개 글을 신고한 내용과, 운영자가 언제 어떻게 처리했는지를 담습니다.
-- post_hide_events : 글을 숨기거나 숨김을 푼 기록을 쌓기만 합니다. 앱은 추가만 하고 고치거나 지우지 않습니다.
--                    신고 때문에 숨긴 경우에는 report_id로 어떤 신고였는지 남깁니다.
--                    (/admin에서 직접 숨기고 푼 기록도 같은 테이블에 쌓입니다)

-- 1) 신고
--    같은 글 + 같은 신고자 조합은 한 번만 있을 수 있습니다. (중복 신고 차단)
--    기록이 남도록 글·회원이 지워져도 함께 지우지(cascade) 않습니다. (글은 Soft Delete라 영향이 없습니다)
create table if not exists public.post_reports (
  id          bigint generated always as identity primary key,
  post_id     bigint not null references public.posts (id),
  reporter_id bigint not null references public.members (id),
  reason      text not null check (reason in ('spam', 'abuse', 'adult', 'illegal', 'other')),
  detail      text check (char_length(detail) <= 300),
  status      text not null default 'pending' check (status in ('pending', 'resolved', 'dismissed')),
  handled_by  bigint references public.members (id),
  handled_at  timestamptz,
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  constraint post_reports_post_reporter_key unique (post_id, reporter_id),
  -- 대기 중인 신고는 처리자·처리일시가 비어 있고, 처리한(완료·반려) 신고는 둘 다 채워져 있어야 합니다.
  constraint post_reports_handled_check check (
    (status = 'pending' and handled_by is null and handled_at is null)
    or (status <> 'pending' and handled_by is not null and handled_at is not null)
  )
);

-- 관리자 화면은 상태별로 최근 신고부터 봅니다.
create index if not exists post_reports_status_idx on public.post_reports (status, id desc);
-- unique (post_id, reporter_id)가 post_id로 시작하므로, 글 기준 조회용 인덱스는 따로 만들지 않습니다.
create index if not exists post_reports_reporter_id_idx on public.post_reports (reporter_id);

-- 2) 숨김 기록: 앱이 숨김 상태를 바꾸는 트랜잭션 안에서 한 줄씩 추가합니다.
create table if not exists public.post_hide_events (
  id         bigint generated always as identity primary key,
  post_id    bigint not null references public.posts (id),
  admin_id   bigint not null references public.members (id),
  action     text not null check (action in ('hide', 'unhide')),
  report_id  bigint references public.post_reports (id),
  created_at timestamptz not null default now()
);

create index if not exists post_hide_events_post_id_idx on public.post_hide_events (post_id, created_at);
create index if not exists post_hide_events_created_at_idx on public.post_hide_events (created_at desc);

-- 브라우저용 공개 키로는 읽고 쓸 수 없게 RLS만 켜고 정책은 만들지 않습니다.
-- (앱은 서버에서 Prisma로만 접근합니다)
alter table public.post_reports enable row level security;
alter table public.post_hide_events enable row level security;
