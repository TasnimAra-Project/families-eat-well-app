-- Library favorites (built-in recipes) vs user-authored rows stay on user_recipes.

create table public.saved_library_recipes (
  user_id uuid not null references auth.users (id) on delete cascade,
  recipe_slug text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_slug)
);

alter table public.saved_library_recipes enable row level security;

create policy "Users manage library saves" on public.saved_library_recipes for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, delete on public.saved_library_recipes to authenticated;

create table public.recipe_inbox (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users (id) on delete cascade,
  recipient_id uuid not null references auth.users (id) on delete cascade,
  recipe_id uuid not null references public.user_recipes (id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint recipe_inbox_distinct check (sender_id <> recipient_id)
);

create index recipe_inbox_recipient_idx on public.recipe_inbox (recipient_id, created_at desc);

alter table public.recipe_inbox enable row level security;

create policy "Recipients read inbox" on public.recipe_inbox for select to authenticated
  using (auth.uid() = recipient_id or auth.uid() = sender_id);

create policy "Users send inbox" on public.recipe_inbox for insert to authenticated
  with check (
    auth.uid() = sender_id
    and exists (select 1 from public.user_recipes ur where ur.id = recipe_id and ur.user_id = auth.uid())
  );

create policy "Recipients mark read" on public.recipe_inbox for update to authenticated
  using (auth.uid() = recipient_id) with check (auth.uid() = recipient_id);

grant select, insert, update on public.recipe_inbox to authenticated;

create policy "Recipients read shared user recipes" on public.user_recipes for select to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.recipe_inbox ri
      where ri.recipe_id = user_recipes.id and ri.recipient_id = auth.uid()
    )
  );

create or replace function public.lookup_user_for_share(target_email text)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  found uuid;
begin
  select id into found from auth.users where lower(email) = lower(trim(target_email)) limit 1;
  return found;
end;
$$;

revoke all on function public.lookup_user_for_share(text) from public;
grant execute on function public.lookup_user_for_share(text) to authenticated;