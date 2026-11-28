-- UZHOV: схема бази даних.
-- Виконати один раз: Supabase → SQL Editor → New query → вставити весь текст → Run.

-- 1. Таблиці ----------------------------------------------------------------

-- Статуси, які власник призначає за email (до реєстрації або після)
create table if not exists public.role_assignments (
  email text primary key,
  role text not null check (role in ('owner', 'editor', 'visitor')),
  updated_at timestamptz not null default now()
);

-- Профіль кожного зареєстрованого користувача
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'visitor' check (role in ('owner', 'editor', 'visitor')),
  created_at timestamptz not null default now()
);

-- Новини для блоку New на головній
create table if not exists public.news (
  id bigint generated always as identity primary key,
  title_uk text not null,
  body_uk text,
  title_en text,
  body_en text,
  link text,
  is_published boolean not null default true,
  published_at timestamptz not null default now()
);

-- 2. Допоміжні функції ------------------------------------------------------

-- Повертає роль поточного користувача (security definer, щоб не було рекурсії RLS)
create or replace function public.current_role_name()
returns text
language sql
security definer
set search_path = public
stable
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Після реєстрації створює профіль і бере статус із role_assignments (або visitor)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    lower(new.email),
    coalesce((select ra.role from public.role_assignments ra where ra.email = lower(new.email)), 'visitor')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Увімкнути захист рядків (RLS) -----------------------------------------

alter table public.role_assignments enable row level security;
alter table public.profiles enable row level security;
alter table public.news enable row level security;

-- 4. Права доступу (Data API) ----------------------------------------------

grant select on public.news to anon;
grant select, insert, update, delete on public.news to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.role_assignments to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- 5. Політики ---------------------------------------------------------------

-- role_assignments: керує тільки owner
create policy "owner manages role assignments"
  on public.role_assignments for all to authenticated
  using (public.current_role_name() = 'owner')
  with check (public.current_role_name() = 'owner');

-- profiles: кожен бачить себе, owner бачить і змінює всіх
create policy "users read own profile"
  on public.profiles for select to authenticated
  using (id = auth.uid());

create policy "owner reads all profiles"
  on public.profiles for select to authenticated
  using (public.current_role_name() = 'owner');

create policy "owner updates profiles"
  on public.profiles for update to authenticated
  using (public.current_role_name() = 'owner')
  with check (public.current_role_name() = 'owner');

-- news: читати можуть усі (тільки опубліковані), писати owner і editor
create policy "anyone reads published news"
  on public.news for select to anon, authenticated
  using (is_published);

create policy "staff reads all news"
  on public.news for select to authenticated
  using (public.current_role_name() in ('owner', 'editor'));

create policy "staff inserts news"
  on public.news for insert to authenticated
  with check (public.current_role_name() in ('owner', 'editor'));

create policy "staff updates news"
  on public.news for update to authenticated
  using (public.current_role_name() in ('owner', 'editor'))
  with check (public.current_role_name() in ('owner', 'editor'));

create policy "staff deletes news"
  on public.news for delete to authenticated
  using (public.current_role_name() in ('owner', 'editor'));

-- 6. Головний адміністратор -------------------------------------------------

insert into public.role_assignments (email, role)
values ('uzhovwatchesco@gmail.com', 'owner')
on conflict (email) do update set role = 'owner', updated_at = now();

-- Якщо акаунт із цим email уже зареєстровано, одразу даємо статус owner
update public.profiles set role = 'owner' where email = 'uzhovwatchesco@gmail.com';
