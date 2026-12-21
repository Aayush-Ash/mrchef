-- LeanMenu schema for Supabase (Postgres).
-- Run in the Supabase SQL editor, or with `supabase db push`.
--
-- user_id is text: either a Supabase Auth user id (auth.uid()) or a guest id
-- ("g_<uuid>") from the app's signed session cookie. Signed-in users reach the
-- tables through their own JWT, so the RLS policies below apply. Guest rows are
-- written by the server with the service-role key, and the server still filters
-- every query by user_id.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- reference data
create table if not exists allergies (
  id text primary key,                 -- e.g. 'peanut', 'tree_nut'
  label text not null
);

create table if not exists ingredients (
  id text primary key,                 -- canonical food name, e.g. 'chickpeas, cooked'
  kcal_100g numeric, protein_g numeric, carbs_g numeric, fat_g numeric,
  fiber_g numeric, sugar_g numeric, sodium_mg numeric,
  source text
);

create table if not exists ingredient_allergens (
  ingredient_id text references ingredients(id) on delete cascade,
  allergen_id text references allergies(id) on delete cascade,
  may_contain boolean not null default false,
  primary key (ingredient_id, allergen_id)
);

-- ---------------------------------------------------------------- per-user data
create table if not exists user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique,
  display_name text,
  allergies text[] not null default '{}',
  allergy_severity text not null default 'moderate' check (allergy_severity in ('mild','moderate','severe')),
  diet text,
  goals text[] not null default '{}',
  dislikes text[] not null default '{}',
  household_size int not null default 2 check (household_size between 1 and 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists user_allergies (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  allergy text not null,
  severity text not null default 'moderate',
  created_at timestamptz not null default now()
);
create index if not exists user_allergies_user on user_allergies(user_id);

create table if not exists recipes (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  dish_name text not null,
  calories numeric,                    -- per serving, from the calculator; null when unavailable
  nutrition_method text not null check (nutrition_method in ('calculated','estimated','unavailable')),
  source_provider text not null,
  data jsonb not null,                 -- the verified recipe as the app reads it
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists recipes_user_created on recipes(user_id, created_at desc);

create table if not exists recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  recipe_id uuid not null references recipes(id) on delete cascade,
  position int not null,
  name text not null,
  amount numeric,
  unit text,
  grams numeric,
  canonical_food text,
  match_confidence numeric,
  created_at timestamptz not null default now()
);
create index if not exists recipe_ingredients_recipe on recipe_ingredients(recipe_id);

create table if not exists saved_recipes (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  recipe_id uuid not null references recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, recipe_id)
);

create table if not exists meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  plan_date date not null,
  meal_type text not null,
  recipe_id uuid not null references recipes(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists meal_plans_user_date on meal_plans(user_id, plan_date);

create table if not exists shopping_items (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  ingredient_name text not null,
  quantity text not null default '',
  is_checked boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists shopping_items_user on shopping_items(user_id);

create table if not exists nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  dish_name text not null,
  calories numeric, protein numeric, fats numeric, fiber numeric, sugar numeric,
  method text not null check (method in ('calculated','estimated','unavailable')),
  source text not null check (source in ('scan','recipe','manual')),
  recipe_id uuid references recipes(id) on delete set null,
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists nutrition_logs_user_logged on nutrition_logs(user_id, logged_at desc);

-- Telemetry: one row per AI attempt. No prompts, no keys.
create table if not exists generation_usage (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  task text not null,
  provider text not null,
  model text not null,
  attempt int not null,
  ok boolean not null,
  outcome text not null,
  latency_ms int not null,
  used_fallback boolean not null default false,
  input_tokens int,
  output_tokens int,
  created_at timestamptz not null default now()
);
create index if not exists generation_usage_created on generation_usage(created_at desc);

-- ---------------------------------------------------------------- row-level security
do $$
declare t text;
begin
  foreach t in array array['user_profiles','user_allergies','recipes','recipe_ingredients','saved_recipes',
                           'meal_plans','shopping_items','nutrition_logs']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists own_rows on %I', t);
    execute format(
      'create policy own_rows on %I for all to authenticated using (user_id = auth.uid()::text) with check (user_id = auth.uid()::text)', t);
  end loop;
end $$;

-- Telemetry is written by the server only; users can read their own rows.
alter table generation_usage enable row level security;
drop policy if exists own_usage_read on generation_usage;
create policy own_usage_read on generation_usage for select to authenticated using (user_id = auth.uid()::text);
drop policy if exists own_usage_insert on generation_usage;
create policy own_usage_insert on generation_usage for insert to authenticated with check (user_id = auth.uid()::text);

-- Reference tables are readable by everyone, writable only with the service role.
alter table allergies enable row level security;
alter table ingredients enable row level security;
alter table ingredient_allergens enable row level security;
drop policy if exists read_all on allergies;
create policy read_all on allergies for select using (true);
drop policy if exists read_all on ingredients;
create policy read_all on ingredients for select using (true);
drop policy if exists read_all on ingredient_allergens;
create policy read_all on ingredient_allergens for select using (true);
