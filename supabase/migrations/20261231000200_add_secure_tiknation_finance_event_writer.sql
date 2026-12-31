create or replace function public.record_tiknation_finance_event(
  p_event_key text,
  p_direction text,
  p_event_type text,
  p_amount_cents bigint,
  p_currency text,
  p_status text,
  p_supporter_user_id uuid default null,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if p_event_key is null or length(p_event_key) < 1 or length(p_event_key) > 255
     or p_direction not in ('income','expense')
     or p_event_type not in ('payment','refund','processor_fee','creator_payout','age_verification','hosting','moderation','other')
     or p_amount_cents is null or p_amount_cents <= 0
     or p_currency !~ '^[A-Z]{3}$'
     or p_status not in ('pending','posted','void')
     or (p_note is not null and length(p_note) > 500) then
    raise exception 'Invalid finance event';
  end if;

  insert into private.platform_finance_ledger
    (event_key,direction,event_type,amount_cents,currency,status,supporter_user_id,note,occurred_at)
  values
    (p_event_key,p_direction,p_event_type,p_amount_cents,p_currency,p_status,p_supporter_user_id,p_note,pg_catalog.now())
  on conflict (event_key) do nothing;
end;
$$;

revoke all on function public.record_tiknation_finance_event(text,text,text,bigint,text,text,uuid,text) from public, anon, authenticated;
grant execute on function public.record_tiknation_finance_event(text,text,text,bigint,text,text,uuid,text) to service_role;
