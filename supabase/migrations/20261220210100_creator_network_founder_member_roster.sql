create or replace function public.creator_network_founder_list_members()
returns table (user_id uuid,username text,display_name text,featured boolean,featured_order integer,joined_at timestamptz)
language plpgsql security definer set search_path = ''
as $function$
begin
  perform moderator_private.assert_tiknation_founder();
  return query select m.user_id,p.username,p.display_name,m.featured,m.featured_order,m.joined_at
  from public.creator_network_members m left join public.profiles p on p.id=m.user_id
  where m.membership_status='active'
  order by m.featured desc,m.featured_order asc,m.joined_at desc limit 200;
end;
$function$;
revoke all on function public.creator_network_founder_list_members() from public,anon;
grant execute on function public.creator_network_founder_list_members() to authenticated;
