create table if not exists public.creator_network_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  creator_handle text not null check (length(trim(creator_handle)) between 2 and 60),
  creator_focus text not null check (creator_focus in ('LIVE streaming','Gaming','Music & performance','Art & design','Video & storytelling','Education & technology','Something else')),
  why_join text not null check (length(trim(why_join)) between 12 and 1200),
  portfolio_url text check (portfolio_url is null or (length(portfolio_url) <= 500 and portfolio_url ~* '^https?://')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','withdrawn')),
  reviewer_note text check (reviewer_note is null or length(reviewer_note) <= 2000),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz
);
create unique index if not exists creator_network_one_active_application_per_user on public.creator_network_applications(user_id) where status in ('pending','approved');
create index if not exists creator_network_applications_queue_idx on public.creator_network_applications(status, created_at desc);
alter table public.creator_network_applications enable row level security;
revoke all privileges on table public.creator_network_applications from anon, authenticated;
grant select (id,user_id,created_at,creator_handle,creator_focus,why_join,portfolio_url,status,reviewer_note,reviewed_at) on public.creator_network_applications to authenticated;
grant insert (user_id,creator_handle,creator_focus,why_join,portfolio_url) on public.creator_network_applications to authenticated;
drop policy if exists "Creators can view their own network application" on public.creator_network_applications;
create policy "Creators can view their own network application" on public.creator_network_applications for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Creators can submit their own network application" on public.creator_network_applications;
create policy "Creators can submit their own network application" on public.creator_network_applications for insert to authenticated with check ((select auth.uid()) = user_id);

create table if not exists public.creator_network_members (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  membership_status text not null default 'active' check (membership_status in ('active','suspended')),
  featured boolean not null default false,
  featured_order integer not null default 100 check (featured_order between 1 and 9999)
);
alter table public.creator_network_members enable row level security;
revoke all privileges on table public.creator_network_members from anon, authenticated;
grant select (user_id,joined_at,featured,featured_order) on public.creator_network_members to anon, authenticated;
drop policy if exists "Public can view featured active network creators" on public.creator_network_members;
create policy "Public can view featured active network creators" on public.creator_network_members for select to anon, authenticated using (membership_status = 'active' and featured = true);

create or replace function public.creator_network_founder_list_applications()
returns table (id uuid,user_id uuid,created_at timestamptz,creator_handle text,creator_focus text,why_join text,portfolio_url text,status text,reviewer_note text,profile_username text,profile_display_name text)
language plpgsql security definer set search_path = ''
as $function$
begin
  perform moderator_private.assert_tiknation_founder();
  return query select a.id,a.user_id,a.created_at,a.creator_handle,a.creator_focus,a.why_join,a.portfolio_url,a.status,a.reviewer_note,p.username,p.display_name
  from public.creator_network_applications a left join public.profiles p on p.id=a.user_id
  order by case when a.status='pending' then 0 else 1 end,a.created_at desc limit 100;
end;
$function$;

create or replace function public.creator_network_founder_review_application(p_application_id uuid,p_status text,p_reviewer_note text)
returns boolean language plpgsql security definer set search_path = ''
as $function$
declare v_user_id uuid;
begin
  perform moderator_private.assert_tiknation_founder();
  if p_status not in ('approved','rejected') then raise exception 'Invalid review decision'; end if;
  if length(trim(coalesce(p_reviewer_note,''))) < 12 then raise exception 'A review note of at least 12 characters is required'; end if;
  update public.creator_network_applications set status=p_status,reviewer_note=left(trim(p_reviewer_note),2000),reviewed_by=(select auth.uid()),reviewed_at=now()
  where id=p_application_id and status='pending' returning user_id into v_user_id;
  if v_user_id is null then return false; end if;
  if p_status='approved' then
    insert into public.creator_network_members(user_id,membership_status) values(v_user_id,'active')
    on conflict(user_id) do update set membership_status='active';
  end if;
  return true;
end;
$function$;

create or replace function public.creator_network_founder_set_featured(p_user_id uuid,p_featured boolean,p_featured_order integer default 100)
returns boolean language plpgsql security definer set search_path = ''
as $function$
begin
  perform moderator_private.assert_tiknation_founder();
  if p_featured_order < 1 or p_featured_order > 9999 then raise exception 'Invalid featured order'; end if;
  update public.creator_network_members set featured=p_featured,featured_order=p_featured_order
  where user_id=p_user_id and membership_status='active';
  return found;
end;
$function$;

revoke all on function public.creator_network_founder_list_applications() from public,anon;
revoke all on function public.creator_network_founder_review_application(uuid,text,text) from public,anon;
revoke all on function public.creator_network_founder_set_featured(uuid,boolean,integer) from public,anon;
grant execute on function public.creator_network_founder_list_applications() to authenticated;
grant execute on function public.creator_network_founder_review_application(uuid,text,text) to authenticated;
grant execute on function public.creator_network_founder_set_featured(uuid,boolean,integer) to authenticated;
