-- Safe to run more than once.
create table if not exists public.people (
  id          uuid primary key default gen_random_uuid(),
  tmdb_id     integer not null unique,
  full_name   text not null,
  aliases     text[] not null default '{}',
  category    text not null default 'actor',
  photo_path  text not null,
  popularity  numeric not null default 0,
  known_for   text[] not null default '{}',
  created_at  timestamptz not null default now()
);

create index if not exists people_category_idx on public.people (category);

create table if not exists public.rounds (
  id           uuid primary key default gen_random_uuid(),
  person_id    uuid not null references public.people (id) on delete cascade,
  created_at   timestamptz not null default now(),
  answered_at  timestamptz,
  correct      boolean,
  guess        text
);

-- RLS with no policies: only the server's secret key can read or write.
alter table public.people enable row level security;
alter table public.rounds enable row level security;

grant select, insert, update, delete on public.people, public.rounds to service_role;

-- Weighted random pick: the chance is proportional to sqrt(popularity).
create or replace function public.pick_person(
  p_category text default 'actor',
  p_exclude uuid[] default '{}'
)
returns setof public.people
language sql
volatile
set search_path = ''
as $$
  select *
  from public.people
  where category = p_category
    and id <> all (p_exclude)
  order by -ln(1.0 - random()) / sqrt(greatest(popularity, 0.01)::double precision)
  limit 1;
$$;

revoke execute on function public.pick_person(text, uuid[]) from public, anon, authenticated;
grant execute on function public.pick_person(text, uuid[]) to service_role;
