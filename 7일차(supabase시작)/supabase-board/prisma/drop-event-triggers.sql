-- 기록 테이블(post_like_events, post_hide_events)의 "추가만 허용" 트리거를 없앱니다.
-- Supabase SQL Editor에서 한 번 실행합니다. 예전 add-post-likes.sql을 이미 실행한 DB에만 필요합니다.
-- (지금의 add-post-likes.sql·add-post-reports.sql에는 트리거가 없습니다)
--
-- 기록은 앱이 상태를 바꾸는 트랜잭션 안에서 함께 추가합니다. 수정·삭제를 DB가 막지는 않습니다.

drop trigger if exists post_like_events_append_only on public.post_like_events;
drop trigger if exists post_like_events_no_truncate on public.post_like_events;
drop function if exists public.reject_post_like_event_change();

drop trigger if exists post_hide_events_append_only on public.post_hide_events;
drop trigger if exists post_hide_events_no_truncate on public.post_hide_events;
drop function if exists public.reject_post_hide_event_change();
