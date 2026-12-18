create table public.comic_vault_device_sessions (
  token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
  role text not null check (role in ('viewer', 'editor')),
  password_version text not null check (password_version ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now()
);
alter table public.comic_vault_device_sessions enable row level security;
revoke all on public.comic_vault_device_sessions from public, anon, authenticated;
grant select, insert, delete on public.comic_vault_device_sessions to service_role;
