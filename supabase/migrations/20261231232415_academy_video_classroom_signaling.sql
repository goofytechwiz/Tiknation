create table public.academy_video_signals (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.academy_workshops(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  peer_id text not null check (char_length(peer_id) between 8 and 80),
  target_peer_id text,
  signal_type text not null check (signal_type in ('join','heartbeat','offer','answer','ice','leave','busy')),
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  created_at timestamptz not null default now()
);

create index academy_video_signals_room_recent_idx
  on public.academy_video_signals (workshop_id, created_at desc);
create index academy_video_signals_peer_idx
  on public.academy_video_signals (workshop_id, peer_id, created_at desc);

alter table public.academy_video_signals enable row level security;
grant select, insert, delete on public.academy_video_signals to authenticated;

create policy "Academy classroom members read video signals"
on public.academy_video_signals for select to authenticated
using (
  exists (select 1 from public.academy_enrollments e
    where e.workshop_id = academy_video_signals.workshop_id and e.student_id = (select auth.uid()))
  or exists (select 1 from public.academy_workshops w
    where w.id = academy_video_signals.workshop_id and w.instructor_id = (select auth.uid()))
  or exists (select 1 from public.academy_staff s where s.user_id = (select auth.uid()))
);

create policy "Academy classroom members send their own video signals"
on public.academy_video_signals for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and (
    exists (select 1 from public.academy_enrollments e
      where e.workshop_id = academy_video_signals.workshop_id and e.student_id = (select auth.uid()))
    or exists (select 1 from public.academy_workshops w
      where w.id = academy_video_signals.workshop_id and w.instructor_id = (select auth.uid()))
    or exists (select 1 from public.academy_staff s where s.user_id = (select auth.uid()))
  )
);

create policy "Academy members clear their own video signals"
on public.academy_video_signals for delete to authenticated
using (sender_id = (select auth.uid()));

alter publication supabase_realtime add table public.academy_video_signals;
