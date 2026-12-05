create table public.recipe_shares (
  token text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  recipe_id uuid not null references public.user_recipes (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (recipe_id)
);

alter table public.recipe_shares enable row level security;

create policy "Users manage their recipe shares" on public.recipe_shares for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.recipe_shares to authenticated;

create or replace function public.shared_recipe(share_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  owner uuid;
  row public.user_recipes%rowtype;
begin
  select rs.user_id into owner from public.recipe_shares rs where rs.token = share_token;
  if owner is null then return null; end if;
  select ur.* into row from public.user_recipes ur
    join public.recipe_shares rs on rs.recipe_id = ur.id
    where rs.token = share_token;
  if not found then return null; end if;
  return jsonb_build_object(
    'title', row.title,
    'source_url', row.source_url,
    'source_label', row.source_label,
    'ingredients', row.ingredients,
    'steps', row.steps,
    'servings', row.servings,
    'total_min', row.total_min,
    'meals', row.meals
  );
end;
$$;

grant execute on function public.shared_recipe(text) to anon, authenticated;