-- UZHOV: сховище фото і таблиця галереї.
-- Виконати один раз: Supabase → SQL Editor → New query → вставити весь текст → Run.

-- 1. Сховище для фото ---------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('project-photos', 'project-photos', true)
on conflict (id) do update set public = true;

-- Читати файли можуть усі
create policy "public reads project photos"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'project-photos');

-- Завантажувати, змінювати і видаляти можуть тільки owner і editor
create policy "staff uploads project photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'project-photos' and public.current_role_name() in ('owner', 'editor'));

create policy "staff updates project photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'project-photos' and public.current_role_name() in ('owner', 'editor'));

create policy "staff deletes project photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'project-photos' and public.current_role_name() in ('owner', 'editor'));

-- 2. Таблиця галереї ----------------------------------------------------------

create table if not exists public.gallery_photos (
  id bigint generated always as identity primary key,
  folder text not null check (folder in ('drafts', 'paper-drafts', 'paper-designs', '2d-models', '3d-models')),
  storage_path text not null,
  public_url text not null,
  position int not null default 1,
  created_at timestamptz not null default now()
);

alter table public.gallery_photos enable row level security;

grant select on public.gallery_photos to anon;
grant select, insert, update, delete on public.gallery_photos to authenticated;

create policy "anyone reads gallery"
  on public.gallery_photos for select to anon, authenticated
  using (true);

create policy "staff inserts gallery"
  on public.gallery_photos for insert to authenticated
  with check (public.current_role_name() in ('owner', 'editor'));

create policy "staff updates gallery"
  on public.gallery_photos for update to authenticated
  using (public.current_role_name() in ('owner', 'editor'))
  with check (public.current_role_name() in ('owner', 'editor'));

create policy "staff deletes gallery"
  on public.gallery_photos for delete to authenticated
  using (public.current_role_name() in ('owner', 'editor'));
