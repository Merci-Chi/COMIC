create table public.comic_vault_shared_state (
  id boolean primary key default true check (id),
  revision bigint not null default 0 check (revision >= 0),
  snapshot jsonb not null default '{"characters":[],"comics":[]}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint comic_vault_shared_shape check (
    jsonb_typeof(snapshot) = 'object' and
    jsonb_typeof(snapshot->'characters') = 'array' and
    jsonb_typeof(snapshot->'comics') = 'array'
  )
);
alter table public.comic_vault_shared_state enable row level security;
revoke all on public.comic_vault_shared_state from public, anon, authenticated;
grant select, insert, update on public.comic_vault_shared_state to service_role;
insert into public.comic_vault_shared_state(id) values(true);
create table public.comic_vault_unlock_limits(
  key text primary key, window_start timestamptz not null default now(), attempts int not null default 1
);
alter table public.comic_vault_unlock_limits enable row level security;
revoke all on public.comic_vault_unlock_limits from public, anon, authenticated;
grant select, insert, update on public.comic_vault_unlock_limits to service_role;
create function public.comic_vault_record_unlock_attempt(p_key text,p_limit integer) returns boolean
language sql security invoker set search_path = '' as $$
  insert into public.comic_vault_unlock_limits as lim(key, window_start, attempts)
  values (p_key, now(), 1)
  on conflict (key) do update set
    window_start = case when lim.window_start < now() - interval '15 minutes' then now() else lim.window_start end,
    attempts = case when lim.window_start < now() - interval '15 minutes' then 1 else least(lim.attempts + 1, 10000) end
  returning attempts <= p_limit;
$$;
revoke all on function public.comic_vault_record_unlock_attempt(text,integer) from public, anon, authenticated;
grant execute on function public.comic_vault_record_unlock_attempt(text,integer) to service_role;
comment on table public.comic_vault_shared_state is 'Publicly viewable Character Vault, edited only through the password-protected comic-vault Edge Function.';
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comic-vault-shared-files', 'comic-vault-shared-files', false, 5242880, array['application/octet-stream']);
create policy "Comic vault shared service only bucket" on storage.objects as restrictive for all to public
using (bucket_id <> 'comic-vault-shared-files') with check (bucket_id <> 'comic-vault-shared-files');