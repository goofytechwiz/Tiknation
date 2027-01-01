-- Keep LIVE chat visibility scoped to active broadcasts and enforce viewer privacy filters.
-- A broad permissive SELECT policy previously OR-ed with the filtering policy,
-- allowing the broad policy to bypass hidden-word and account-restriction checks.

drop policy if exists "Signed-in users can read chat for live sessions" on public.live_chat_messages;
drop policy if exists "Filter LIVE chat using viewer privacy filters" on public.live_chat_messages;

create policy "Viewers read filtered LIVE chat"
on public.live_chat_messages
for select
to authenticated
using (
  exists (
    select 1
    from public.live_sessions s
    where s.id = live_chat_messages.session_id
      and s.status = 'live'
  )
  and (
    user_id = (select auth.uid())
    or (
      not exists (
        select 1
        from public.tiknation_restricted_accounts ra
        where ra.user_id = (select auth.uid())
          and ra.restricted_user_id = live_chat_messages.user_id
      )
      and not private.is_blocked_with_user(live_chat_messages.user_id)
      and private.tiknation_comment_passes_hidden_words(
        live_chat_messages.message,
        (select auth.uid())
      )
    )
  )
);
