-- Upgrade 003: Dark-mode-ready complete features
-- Account status/deactivation, Task Categories & Custom Colors,
-- Group Roles (owner/admin/member), and Live Activity Logs.
-- Paste and Run this once in Supabase Dashboard -> SQL Editor.

-- 1. Profiles: account status, deactivation timestamp, and terms acceptance
alter table public.profiles
  add column if not exists account_status text not null default 'active',
  add column if not exists deactivated_at timestamptz,
  add column if not exists terms_accepted_at timestamptz;

alter table public.profiles
  drop constraint if exists profiles_account_status_check;
alter table public.profiles
  add constraint profiles_account_status_check
  check (account_status in ('active', 'deactivated'));

-- Update signup trigger to record terms acceptance timestamp if supplied
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, terms_accepted_at)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    case
      when coalesce(new.raw_user_meta_data ->> 'terms_accepted', '') = 'true' then now()
      else null
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 2. Group roles: support owner, admin, member
alter table public.group_members
  drop constraint if exists group_members_role_check;
alter table public.group_members
  add constraint group_members_role_check
  check (role in ('owner', 'admin', 'member'));

create or replace function public.is_group_manager(target_group_id uuid)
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
      and role in ('owner', 'admin')
  );
$$;

-- Allow owners & admins to edit group details
drop policy if exists "groups_update_owner" on public.groups;
drop policy if exists "groups_update_manager" on public.groups;
create policy "groups_update_manager" on public.groups
  for update using (public.is_group_manager(id)) with check (public.is_group_manager(id));

-- Allow owners to promote/demote non-owner members
drop policy if exists "group_members_update_owner" on public.group_members;
create policy "group_members_update_owner" on public.group_members
  for update
  using (public.is_group_owner(group_id) and role <> 'owner')
  with check (public.is_group_owner(group_id) and role in ('admin', 'member'));

-- Allow self-leave (non-owners), owner removal, or admin removing plain members
drop policy if exists "group_members_delete_self_or_owner" on public.group_members;
create policy "group_members_delete_self_or_owner" on public.group_members
  for delete using (
    (user_id = auth.uid() and role <> 'owner')
    or (public.is_group_owner(group_id) and role <> 'owner')
    or (public.is_group_manager(group_id) and role = 'member')
  );

grant update on public.group_members to authenticated;

-- 3. Task Categories & Custom Colors
create table if not exists public.task_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  group_id uuid references public.groups (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 40),
  color text not null default '#2563EB' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now()
);

create index if not exists idx_task_categories_user on public.task_categories (user_id) where group_id is null;
create index if not exists idx_task_categories_group on public.task_categories (group_id) where group_id is not null;

alter table public.tasks
  add column if not exists category_id uuid references public.task_categories (id) on delete set null,
  add column if not exists color text;

alter table public.tasks
  drop constraint if exists tasks_color_hex_check;
alter table public.tasks
  add constraint tasks_color_hex_check
  check (color is null or color ~ '^#[0-9A-Fa-f]{6}$');

alter table public.task_categories enable row level security;

drop policy if exists "categories_select_own_or_group" on public.task_categories;
create policy "categories_select_own_or_group" on public.task_categories
  for select using (
    (group_id is null and user_id = auth.uid())
    or (group_id is not null and public.is_group_member(group_id))
  );

drop policy if exists "categories_insert_own_or_group" on public.task_categories;
create policy "categories_insert_own_or_group" on public.task_categories
  for insert with check (
    user_id = auth.uid()
    and (group_id is null or public.is_group_member(group_id))
  );

drop policy if exists "categories_update_own_or_group" on public.task_categories;
create policy "categories_update_own_or_group" on public.task_categories
  for update using (
    (group_id is null and user_id = auth.uid())
    or (group_id is not null and public.is_group_member(group_id))
  ) with check (
    (group_id is null and user_id = auth.uid())
    or (group_id is not null and public.is_group_member(group_id))
  );

drop policy if exists "categories_delete_own_or_group" on public.task_categories;
create policy "categories_delete_own_or_group" on public.task_categories
  for delete using (
    (group_id is null and user_id = auth.uid())
    or (group_id is not null and public.is_group_member(group_id))
  );

grant select, insert, update, delete on public.task_categories to authenticated;

-- 4. Activity Logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  group_id uuid references public.groups (id) on delete cascade,
  entity_type text not null check (entity_type in ('task', 'group', 'account')),
  action text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_user_created
  on public.activity_logs (user_id, created_at desc);
create index if not exists idx_activity_logs_group_created
  on public.activity_logs (group_id, created_at desc) where group_id is not null;

alter table public.activity_logs enable row level security;

drop policy if exists "activity_logs_select_own_or_group" on public.activity_logs;
create policy "activity_logs_select_own_or_group" on public.activity_logs
  for select using (
    (group_id is null and user_id = auth.uid())
    or (group_id is not null and public.is_group_member(group_id))
  );

drop policy if exists "activity_logs_insert_own_or_group" on public.activity_logs;
create policy "activity_logs_insert_own_or_group" on public.activity_logs
  for insert with check (
    user_id = auth.uid()
    and (group_id is null or public.is_group_member(group_id))
  );

grant select, insert on public.activity_logs to authenticated;

-- Automatic activity triggers for tasks & group membership
create or replace function public.log_task_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid;
  v_group_name text;
  v_suffix text := '';
begin
  v_actor := coalesce(auth.uid(), case when tg_op = 'DELETE' then old.user_id else new.user_id end);
  if v_actor is null then
    return coalesce(new, old);
  end if;

  if coalesce(new.group_id, old.group_id) is not null then
    select name into v_group_name from public.groups where id = coalesce(new.group_id, old.group_id);
    if v_group_name is not null then
      v_suffix := ' in ' || v_group_name;
    end if;
  end if;

  if tg_op = 'INSERT' then
    insert into public.activity_logs (user_id, group_id, entity_type, action, summary)
    values (v_actor, new.group_id, 'task', 'created', 'Created task "' || new.title || '"' || v_suffix);
  elsif tg_op = 'UPDATE' then
    if new.status = 'done' and old.status is distinct from 'done' then
      insert into public.activity_logs (user_id, group_id, entity_type, action, summary)
      values (v_actor, new.group_id, 'task', 'completed', 'Completed task "' || new.title || '"' || v_suffix);
    elsif new.status <> 'done' and old.status = 'done' then
      insert into public.activity_logs (user_id, group_id, entity_type, action, summary)
      values (v_actor, new.group_id, 'task', 'reopened', 'Reopened task "' || new.title || '"' || v_suffix);
    elsif new.title is distinct from old.title or new.priority is distinct from old.priority or new.due_date is distinct from old.due_date or new.assigned_to is distinct from old.assigned_to or new.category_id is distinct from old.category_id or new.color is distinct from old.color then
      insert into public.activity_logs (user_id, group_id, entity_type, action, summary)
      values (v_actor, new.group_id, 'task', 'updated', 'Updated task "' || new.title || '"' || v_suffix);
    end if;
  elsif tg_op = 'DELETE' then
    insert into public.activity_logs (user_id, group_id, entity_type, action, summary)
    values (v_actor, old.group_id, 'task', 'deleted', 'Deleted task "' || old.title || '"' || v_suffix);
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_tasks_activity_log on public.tasks;
create trigger trg_tasks_activity_log
  after insert or update or delete on public.tasks
  for each row execute function public.log_task_activity();

create or replace function public.log_group_member_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid;
  v_group_name text;
  v_target_name text;
begin
  v_actor := coalesce(auth.uid(), case when tg_op = 'DELETE' then old.user_id else new.user_id end);
  if v_actor is null then
    return coalesce(new, old);
  end if;

  select name into v_group_name from public.groups where id = coalesce(new.group_id, old.group_id);
  select coalesce(nullif(trim(full_name), ''), split_part(email, '@', 1), 'a member')
    into v_target_name
  from public.profiles
  where id = coalesce(new.user_id, old.user_id);

  if tg_op = 'INSERT' then
    insert into public.activity_logs (user_id, group_id, entity_type, action, summary)
    values (
      v_actor,
      new.group_id,
      'group',
      case when new.role = 'owner' then 'created' else 'joined' end,
      case
        when new.role = 'owner' then 'Created group "' || coalesce(v_group_name, 'Workspace') || '"'
        else 'Joined group "' || coalesce(v_group_name, 'Workspace') || '"'
      end
    );
  elsif tg_op = 'UPDATE' and new.role is distinct from old.role then
    insert into public.activity_logs (user_id, group_id, entity_type, action, summary)
    values (
      v_actor,
      new.group_id,
      'group',
      'role_changed',
      'Changed ' || coalesce(v_target_name, 'member') || '''s role to ' || new.role || ' in ' || coalesce(v_group_name, 'group')
    );
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_group_members_activity_log on public.group_members;
create trigger trg_group_members_activity_log
  after insert or update on public.group_members
  for each row execute function public.log_group_member_activity();

-- Enable Realtime on new tables
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'activity_logs'
  ) then
    alter publication supabase_realtime add table public.activity_logs;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'task_categories'
  ) then
    alter publication supabase_realtime add table public.task_categories;
  end if;
end;
$$;
