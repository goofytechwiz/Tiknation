-- Keep internal behavior signals, per-user hashing salts, and auth-contact history
-- protected by RLS. Access remains limited to trusted database owners/service_role.
alter table private.tiknation_behavior_events enable row level security;
alter table private.tiknation_behavior_salts enable row level security;
alter table private.tiknation_auth_contact_change_history enable row level security;

revoke all on table private.tiknation_behavior_events from anon, authenticated;
revoke all on table private.tiknation_behavior_salts from anon, authenticated;
revoke all on table private.tiknation_auth_contact_change_history from anon, authenticated;

grant select, insert, delete on table private.tiknation_behavior_events to service_role;
grant select, insert on table private.tiknation_auth_contact_change_history to service_role;
