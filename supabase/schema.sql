-- Taskora — Collaborative To-Do Database Schema
-- Run this once in your Supabase Dashboard -> SQL Editor.

-- 1. Profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  workspace_title text not null default '',
  default_view text not null default '/dashboard' check (default_view in ('/dashboard', '/tasks', '/groups')),
  created_at timestamptz not null default now()
);

-- 2. Groups
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  description text not null default '',
  invite_code text not null unique default substr(md5(gen_random_uuid()::text), 1, 10),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Group Members
create table if not exists public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- 4. Tasks (group_id IS NULL = personal task; group_id IS NOT NULL = shared group task)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  group_id uuid references public.groups (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date,
  assigned_to uuid references auth.users (id) on delete set null,
  completed_by uuid references auth.users (id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Notifications (group completion alerts)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  group_id uuid references public.groups (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete cascade,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_created on public.notifications (user_id, created_at desc);

create index if not exists idx_tasks_user_personal on public.tasks (user_id, created_at desc) where group_id is null;
create index if not exists idx_tasks_group on public.tasks (group_id, created_at desc) where group_id is not null;
create index if not exists idx_group_members_user on public.group_members (user_id);

-- Auto-update updated_at on tasks
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- Auto-create profile when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- SECURITY DEFINER helpers to keep RLS policies non-recursive and atomic
create or replace function public.is_group_member(target_group_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = target_group_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_group_owner(target_group_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = target_group_id
      and user_id = auth.uid()
      and role = 'owner'
  );
$$;

create or replace function public.shares_group_with(target_user_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members gm1
    join public.group_members gm2 on gm1.group_id = gm2.group_id
    where gm1.user_id = auth.uid()
      and gm2.user_id = target_user_id
  );
$$;

create or replace function public.create_group_with_owner(p_name text, p_description text default '')
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if char_length(trim(coalesce(p_name, ''))) = 0 then
    raise exception 'Group name is required';
  end if;

  insert into public.groups (name, description, created_by)
  values (trim(p_name), trim(coalesce(p_description, '')), auth.uid())
  returning id into v_group_id;

  insert into public.group_members (group_id, user_id, role)
  values (v_group_id, auth.uid(), 'owner');

  return v_group_id;
end;
$$;

create or replace function public.join_group_by_code(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select id into v_group_id
  from public.groups
  where lower(invite_code) = lower(trim(coalesce(p_code, '')))
  limit 1;

  if v_group_id is null then
    raise exception 'Invalid invite code';
  end if;

  insert into public.group_members (group_id, user_id, role)
  values (v_group_id, auth.uid(), 'member')
  on conflict (group_id, user_id) do nothing;

  return v_group_id;
end;
$$;

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.tasks enable row level security;

-- Profiles policies
drop policy if exists "profiles_select_self_or_teammate" on public.profiles;
create policy "profiles_select_self_or_teammate" on public.profiles
  for select using (auth.uid() = id or public.shares_group_with(id));

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Groups policies
drop policy if exists "groups_select_members" on public.groups;
create policy "groups_select_members" on public.groups
  for select using (public.is_group_member(id));

drop policy if exists "groups_update_owner" on public.groups;
create policy "groups_update_owner" on public.groups
  for update using (public.is_group_owner(id)) with check (public.is_group_owner(id));

drop policy if exists "groups_delete_owner" on public.groups;
create policy "groups_delete_owner" on public.groups
  for delete using (public.is_group_owner(id));

-- Group members policies
drop policy if exists "group_members_select_members" on public.group_members;
create policy "group_members_select_members" on public.group_members
  for select using (public.is_group_member(group_id));

drop policy if exists "group_members_delete_self_or_owner" on public.group_members;
create policy "group_members_delete_self_or_owner" on public.group_members
  for delete using (
    (user_id = auth.uid() and role <> 'owner')
    or public.is_group_owner(group_id)
  );

-- Tasks policies (personal tasks OR shared group tasks)
drop policy if exists "tasks_select_own_or_group" on public.tasks;
create policy "tasks_select_own_or_group" on public.tasks
  for select using (
    (group_id is null and user_id = auth.uid())
    or (group_id is not null and public.is_group_member(group_id))
  );

drop policy if exists "tasks_insert_own_or_group" on public.tasks;
create policy "tasks_insert_own_or_group" on public.tasks
  for insert with check (
    user_id = auth.uid()
    and (
      group_id is null
      or public.is_group_member(group_id)
    )
  );

drop policy if exists "tasks_update_own_or_group" on public.tasks;
create policy "tasks_update_own_or_group" on public.tasks
  for update using (
    (group_id is null and user_id = auth.uid())
    or (group_id is not null and public.is_group_member(group_id))
  ) with check (
    (group_id is null and user_id = auth.uid())
    or (group_id is not null and public.is_group_member(group_id))
  );

drop policy if exists "tasks_delete_own_or_group" on public.tasks;
create policy "tasks_delete_own_or_group" on public.tasks
  for delete using (
    (group_id is null and user_id = auth.uid())
    or (group_id is not null and public.is_group_member(group_id))
  );

-- Ensure authenticated users can call the API on these tables and RPCs
grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, update, delete on public.groups to authenticated;
grant select, delete on public.group_members to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, update, delete on public.notifications to authenticated;
grant execute on function public.create_group_with_owner(text, text) to authenticated;
grant execute on function public.join_group_by_code(text) to authenticated;

-- Task completion stamp & group completion notifications
create or replace function public.stamp_task_completion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'done' and (old.status is distinct from 'done') then
    new.completed_by = coalesce(new.completed_by, auth.uid());
    new.completed_at = coalesce(new.completed_at, now());
  elsif new.status <> 'done' and old.status = 'done' then
    new.completed_by = null;
    new.completed_at = null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_tasks_completion_stamp on public.tasks;
create trigger trg_tasks_completion_stamp
  before update on public.tasks
  for each row execute function public.stamp_task_completion();

create or replace function public.notify_group_task_completed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id uuid;
  v_actor_name text;
  v_group_name text;
begin
  if new.group_id is null then
    return new;
  end if;

  if new.status = 'done' and (old.status is distinct from 'done') then
    v_actor_id := coalesce(new.completed_by, auth.uid());

    select coalesce(nullif(trim(full_name), ''), split_part(email, '@', 1), 'A teammate')
      into v_actor_name
    from public.profiles
    where id = v_actor_id;

    select name into v_group_name
    from public.groups
    where id = new.group_id;

    insert into public.notifications (user_id, actor_id, group_id, task_id, message)
    select
      gm.user_id,
      v_actor_id,
      new.group_id,
      new.id,
      coalesce(v_actor_name, 'A teammate') || ' completed "' || new.title || '" in ' || coalesce(v_group_name, 'a group')
    from public.group_members gm
    where gm.group_id = new.group_id
      and gm.user_id is distinct from v_actor_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_tasks_notify_group_completion on public.tasks;
create trigger trg_tasks_notify_group_completion
  after update on public.tasks
  for each row execute function public.notify_group_task_completed();

alter table public.notifications enable row level security;

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications
  for select using (user_id = auth.uid());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own" on public.notifications
  for delete using (user_id = auth.uid());

-- Enable Realtime for live group collaboration on tasks, group_members & notifications
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'group_members'
  ) then
    alter publication supabase_realtime add table public.group_members;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;
