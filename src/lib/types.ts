export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";
export type DefaultView = "/dashboard" | "/tasks" | "/groups";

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
  role: "owner" | "member";
  joined_at: string;
  profile: {
    id: string;
    full_name: string;
    email: string;
  } | null;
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
