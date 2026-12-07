export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";
export type DefaultView = "/dashboard" | "/tasks" | "/groups";
export type AccountStatus = "active" | "deactivated";
export type GroupRole = "owner" | "admin" | "member";
export type ActivityEntityType = "task" | "group" | "account";

export interface ActionState {
  error?: string;
  success?: string;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  workspace_title: string;
  default_view: DefaultView;
  account_status?: AccountStatus;
  deactivated_at?: string | null;
  terms_accepted_at?: string | null;
  created_at: string;
}

export interface GroupRecord {
  id: string;
  name: string;
  description: string;
  invite_code: string;
  created_by: string | null;
  created_at: string;
}

export interface GroupMemberWithProfile {
  group_id: string;
  user_id: string;
  role: GroupRole;
  joined_at: string;
  profile: {
    id: string;
    full_name: string;
    email: string;
  } | null;
}

export interface TaskCategory {
  id: string;
  user_id: string;
  group_id: string | null;
  name: string;
  color: string;
  created_at: string;
}

export interface TaskItem {
  id: string;
  user_id: string;
  group_id: string | null;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  assigned_to: string | null;
  category_id?: string | null;
  color?: string | null;
  completed_by?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  actor_id: string | null;
  group_id: string | null;
  task_id: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface ActivityLogItem {
  id: string;
  user_id: string;
  group_id: string | null;
  entity_type: ActivityEntityType;
  action: string;
  summary: string;
  created_at: string;
}
