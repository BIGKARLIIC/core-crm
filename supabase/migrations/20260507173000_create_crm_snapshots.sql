create table if not exists public.crm_snapshots (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint crm_snapshots_data_object check (jsonb_typeof(data) = 'object')
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_crm_snapshots_updated_at on public.crm_snapshots;
create trigger set_crm_snapshots_updated_at
before update on public.crm_snapshots
for each row
execute function public.set_updated_at();

alter table public.crm_snapshots enable row level security;

drop policy if exists "CRM snapshots can be read by the app" on public.crm_snapshots;
create policy "CRM snapshots can be read by the app"
on public.crm_snapshots
for select
to anon, authenticated
using (id = 'default');

drop policy if exists "CRM snapshots can be inserted by the app" on public.crm_snapshots;
create policy "CRM snapshots can be inserted by the app"
on public.crm_snapshots
for insert
to anon, authenticated
with check (id = 'default');

drop policy if exists "CRM snapshots can be updated by the app" on public.crm_snapshots;
create policy "CRM snapshots can be updated by the app"
on public.crm_snapshots
for update
to anon, authenticated
using (id = 'default')
with check (id = 'default');
