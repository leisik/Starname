-- Difficulty levels. Safe to run more than once.

-- Total TMDB votes of the movies the person has a lead part in (see the seed
-- script). Unlike popularity, it does not follow what is trending this week.
alter table public.people add column if not exists fame integer not null default 0;

-- A random person whose fame rank is between p_from and p_to (null: no end).
-- Popularity breaks ties, so levels also work before the next seed run.
drop function if exists public.pick_person(text, uuid[]);
create or replace function public.pick_person(
  p_category text default 'actor',
  p_exclude uuid[] default '{}',
  p_from int default 1,
  p_to int default null
)
returns setof public.people
language sql
volatile
set search_path = ''
as $$
  with ranked as (
    select id, row_number() over (order by fame desc, popularity desc, id) as rank
    from public.people
    where category = p_category
  )
  select p.*
  from public.people p
  join ranked r on r.id = p.id
  where r.rank >= p_from
    and (p_to is null or r.rank <= p_to)
    and p.id <> all (p_exclude)
  order by random()
  limit 1;
$$;

revoke execute on function public.pick_person(text, uuid[], int, int) from public, anon, authenticated;
grant execute on function public.pick_person(text, uuid[], int, int) to service_role;
