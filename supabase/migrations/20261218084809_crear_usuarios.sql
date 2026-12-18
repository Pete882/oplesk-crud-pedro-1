create table if not exists public.usuarios (
  id uuid primary key default gen_random_uuid(),
  correo text unique not null,
  nombre text not null,
  creado_en timestamptz not null default now(),
  deleted_at timestamptz
);

alter table public.usuarios enable row level security;

revoke all on table public.usuarios from anon, authenticated;
grant select, insert, update on table public.usuarios to service_role;