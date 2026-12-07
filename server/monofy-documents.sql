-- Apply only to the dedicated Monofy Supabase project, never the shared UWY database.
create table public.monofy_documents (
  owner text not null check (owner ~ '^[0-9a-f]{64}$'),
  id uuid not null,
  title text not null check (char_length(title) between 1 and 200),
  document jsonb not null check (jsonb_typeof(document) = 'object'),
  updated_at timestamptz not null default now(),
  primary key(owner,id)
);
create index monofy_documents_by_owner on public.monofy_documents(owner,updated_at desc);
alter table public.monofy_documents enable row level security;
revoke all on table public.monofy_documents from public, anon, authenticated;
grant select,insert,update on table public.monofy_documents to service_role;
