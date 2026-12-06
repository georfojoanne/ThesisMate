export type DatabaseStatus = 'loading' | 'ready' | 'error';

export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';
export type StageStatus = 'not_started' | 'in_progress' | 'completed';

export type ProjectRow = {
  id: number;
  name: string;
  description: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
};

export type MemberRow = {
  id: number;
  project_id: number;
  name: string;
  role: string;
  responsibility: string;
  initials: string;
  color: string;
  created_at: string;
};

export type StageRow = {
  id: number;
  project_id: number;
  title: string;
  subtitle: string | null;
  sort_order: number;
  color: string;
  icon: string;
};

export type TaskRow = {
  id: number;
  project_id: number;
  stage_id: number | null;
  assigned_member_id: number | null;
  title: string;
  due_date: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  created_at: string;
  updated_at: string;
};

export type MaterialRow = {
  id: number;
  project_id: number;
  name: string;
  quantity: string;
  quantity_value: number;
  unit: string;
  unit_cost_cents: number;
  estimated_cost_cents: number;
  purchased: number;
  created_at: string;
  updated_at: string;
};

export type ContributionRow = {
  id: number;
  project_id: number;
  member_id: number | null;
  amount_cents: number;
  contributed_at: string;
  note: string | null;
};

export type ExpenseRow = {
  id: number;
  project_id: number;
  material_id: number | null;
  description: string;
  amount_cents: number;
  spent_at: string;
  note: string | null;
};
