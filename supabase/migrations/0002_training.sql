-- Training mode. Safe to run more than once.

-- TMDB's value: 0 unknown, 1 female, 2 male, 3 non-binary.
alter table public.people add column if not exists gender smallint not null default 0;

-- Wrong answers for a multiple-choice question: other people of the same
-- gender (anyone, if it is unknown), more likely when better known.
create or replace function public.pick_options(p_person uuid, p_count int default 24)
returns setof public.people
language sql
volatile
set search_path = ''
as $$
  select o.*
  from public.people o
  join public.people t on t.id = p_person
  where o.id <> t.id
    and o.category = t.category
    and (t.gender not in (1, 2) or o.gender = t.gender)
  order by -ln(1.0 - random()) / sqrt(greatest(o.popularity, 0.01)::double precision)
  limit p_count;
$$;

-- The best-known people that are not in p_seen yet.
create or replace function public.pick_new(
  p_seen uuid[] default '{}',
  p_limit int default 20,
  p_category text default 'actor'
)
returns setof public.people
language sql
stable
set search_path = ''
as $$
  select *
  from public.people
  where category = p_category
    and id <> all (p_seen)
  order by popularity desc
  limit p_limit;
$$;

revoke execute on function public.pick_options(uuid, int) from public, anon, authenticated;
revoke execute on function public.pick_new(uuid[], int, text) from public, anon, authenticated;
grant execute on function public.pick_options(uuid, int) to service_role;
grant execute on function public.pick_new(uuid[], int, text) to service_role;
