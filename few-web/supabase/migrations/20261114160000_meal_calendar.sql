-- Calendar meals by real date (separate from the Mon–Sun week grid).

create table public.meal_calendar_slots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_date date not null,
  meal text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  recipe_slug text not null,
  unique (user_id, plan_date, meal)
);

alter table public.meal_calendar_slots enable row level security;

create policy "Users read calendar meals" on public.meal_calendar_slots for select to authenticated using (auth.uid() = user_id);
create policy "Users add calendar meals" on public.meal_calendar_slots for insert to authenticated with check (auth.uid() = user_id);
create policy "Users update calendar meals" on public.meal_calendar_slots for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete calendar meals" on public.meal_calendar_slots for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.meal_calendar_slots to authenticated;