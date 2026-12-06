-- Upgrade 002: Task completion metadata ("Completed by") + Live Group Notifications
-- Paste and Run this once in Supabase Dashboard -> SQL Editor.

-- 1. Track who completed a task and when
alter table public.tasks
  add column if not exists completed_by uuid references auth.users (id) on delete set null,
  add column if not exists completed_at timestamptz;

-- 2. Notifications table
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

create index if not exists idx_notifications_user_created
  on public.notifications (user_id, created_at desc);

-- 3. Auto-stamp completed_by & completed_at when task status changes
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

-- 4. Notify other group members when a group task is marked done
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

-- 5. RLS & grants for notifications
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

grant select, update, delete on public.notifications to authenticated;

-- 6. Enable Realtime on notifications so the top-bar bell updates live
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;
