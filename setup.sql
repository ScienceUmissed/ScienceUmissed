-- Run ONCE in Supabase: SQL Editor > New query > paste > Run

-- 1. Profiles (one per learner, plus you as admin)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, full_name text, grade int, phone text,
  role   text not null default 'student' check (role in ('student','admin')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz default now()
);

create or replace function public.is_admin() returns boolean
language sql security definer set search_path = public stable as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;

create or replace function public.is_approved() returns boolean
language sql security definer set search_path = public stable as
$$ select exists (select 1 from profiles where id = auth.uid() and status = 'approved') $$;

-- New signups become 'pending' students. Only your email becomes admin.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare is_boss boolean := lower(new.email) = 'tsimbinimark@gmail.com';
begin
  insert into profiles (id, email, full_name, grade, phone, role, status)
  values (new.id, new.email,
          new.raw_user_meta_data->>'full_name',
          nullif(new.raw_user_meta_data->>'grade','')::int,
          new.raw_user_meta_data->>'phone',
          case when is_boss then 'admin' else 'student' end,
          case when is_boss then 'approved' else 'pending' end)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Existing accounts: learners become 'pending', your email becomes admin
insert into public.profiles (id, email, role, status)
select id, email,
  case when lower(email)='tsimbinimark@gmail.com' then 'admin' else 'student' end,
  case when lower(email)='tsimbinimark@gmail.com' then 'approved' else 'pending' end
from auth.users on conflict (id) do nothing;

alter table public.profiles enable row level security;
drop policy if exists "profiles read"   on public.profiles;
drop policy if exists "profiles update" on public.profiles;
drop policy if exists "profiles delete" on public.profiles;
create policy "profiles read"   on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles update" on public.profiles for update using (public.is_admin()) with check (public.is_admin());
create policy "profiles delete" on public.profiles for delete using (public.is_admin());

-- 2. Videos
create table if not exists public.videos (
  id bigint generated always as identity primary key,
  title text not null,
  subject text not null check (subject in ('math','physics')),
  grade int,                -- null = both grades
  storage_path text,        -- uploaded file
  url text,                 -- or an external link
  created_at timestamptz default now()
);
alter table public.videos enable row level security;
drop policy if exists "videos read"  on public.videos;
drop policy if exists "videos admin" on public.videos;
create policy "videos read"  on public.videos for select using (public.is_approved() or public.is_admin());
create policy "videos admin" on public.videos for all using (public.is_admin()) with check (public.is_admin());

-- 3. Class schedule shown on the home page
create table if not exists public.home_content (
  id bigint generated always as identity primary key,
  class_link text,
  grade11_topic text, grade11_start text, grade11_end text,
  grade12_topic text, grade12_start text, grade12_end text
);
alter table public.home_content enable row level security;
drop policy if exists "home read"  on public.home_content;
drop policy if exists "home admin" on public.home_content;
create policy "home read"  on public.home_content for select using (true);
create policy "home admin" on public.home_content for all using (public.is_admin()) with check (public.is_admin());

-- 4. Private storage bucket for video files
insert into storage.buckets (id, name, public) values ('videos','videos',false) on conflict do nothing;
drop policy if exists "videos files read"  on storage.objects;
drop policy if exists "videos files admin" on storage.objects;
create policy "videos files read"  on storage.objects for select
  using (bucket_id='videos' and (public.is_approved() or public.is_admin()));
create policy "videos files admin" on storage.objects for all
  using (bucket_id='videos' and public.is_admin()) with check (bucket_id='videos' and public.is_admin());
