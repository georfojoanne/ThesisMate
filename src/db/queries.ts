import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  ContributionRow,
  ExpenseRow,
  MaterialRow,
  MemberRow,
  ProjectRow,
  StageRow,
  StageStatus,
  TaskPriority,
  TaskRow,
  TaskStatus,
} from '@/db/types';

export type StageWithProgress = StageRow & {
  total_tasks: number;
  completed_tasks: number;
  progress: number;
  status: StageStatus;
};

export type TaskWithRelations = TaskRow & {
  stage_title: string | null;
  stage_color: string | null;
  member_name: string | null;
  member_initials: string | null;
  member_color: string | null;
};

export type ProjectProgress = {
  total_tasks: number;
  completed_tasks: number;
  progress: number;
};

export type ContributionWithMember = ContributionRow & { member_name: string | null };
export type ExpenseWithMaterial = ExpenseRow & { material_name: string | null };

export type FinancialSummary = {
  contributions: ContributionWithMember[];
  expenses: ExpenseWithMaterial[];
  contribution_total_cents: number;
  expense_total_cents: number;
  balance_cents: number;
};

export async function getProject(db: SQLiteDatabase) {
  return db.getFirstAsync<ProjectRow>('SELECT * FROM projects WHERE id = 1');
}

export async function getMembers(db: SQLiteDatabase) {
  return db.getAllAsync<MemberRow>(
    'SELECT * FROM members WHERE project_id = 1 ORDER BY id ASC',
  );
}

export async function getStagesWithProgress(db: SQLiteDatabase) {
  const rows = await db.getAllAsync<StageRow & { total_tasks: number; completed_tasks: number }>(
    `SELECT
       stages.*,
       COUNT(tasks.id) AS total_tasks,
       COALESCE(SUM(CASE WHEN tasks.status = 'done' THEN 1 ELSE 0 END), 0) AS completed_tasks
     FROM stages
     LEFT JOIN tasks ON tasks.stage_id = stages.id AND tasks.project_id = stages.project_id
     WHERE stages.project_id = 1
     GROUP BY stages.id
     ORDER BY stages.sort_order ASC`,
  );

  return rows.map<StageWithProgress>((stage) => {
    const progress = stage.total_tasks === 0 ? 0 : stage.completed_tasks / stage.total_tasks;
    const status: StageStatus =
      stage.total_tasks === 0
        ? 'not_started'
        : stage.completed_tasks === 0
          ? 'not_started'
          : stage.completed_tasks === stage.total_tasks
            ? 'completed'
            : 'in_progress';
    return { ...stage, progress, status };
  });
}

export async function getProjectProgress(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<ProjectProgress>(
    `SELECT
       COUNT(*) AS total_tasks,
       COALESCE(SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END), 0) AS completed_tasks
     FROM tasks
     WHERE project_id = 1`,
  );
  const totalTasks = row?.total_tasks ?? 0;
  const completedTasks = row?.completed_tasks ?? 0;
  return {
    total_tasks: totalTasks,
    completed_tasks: completedTasks,
    progress: totalTasks === 0 ? 0 : completedTasks / totalTasks,
  };
}

export async function getTasks(db: SQLiteDatabase) {
  return db.getAllAsync<TaskWithRelations>(
    `SELECT
       tasks.*,
       stages.title AS stage_title,
       stages.color AS stage_color,
       members.name AS member_name,
       members.initials AS member_initials,
       members.color AS member_color
     FROM tasks
     LEFT JOIN stages ON stages.id = tasks.stage_id AND stages.project_id = tasks.project_id
     LEFT JOIN members ON members.id = tasks.assigned_member_id AND members.project_id = tasks.project_id
     WHERE tasks.project_id = 1
     ORDER BY
       CASE tasks.status WHEN 'in_progress' THEN 0 WHEN 'todo' THEN 1 ELSE 2 END,
       CASE WHEN tasks.due_date IS NULL THEN 1 ELSE 0 END,
       tasks.due_date ASC,
       tasks.id ASC`,
  );
}

export async function getMaterials(db: SQLiteDatabase) {
  return db.getAllAsync<MaterialRow>(
    'SELECT * FROM materials WHERE project_id = 1 ORDER BY id ASC',
  );
}

export async function getContributions(db: SQLiteDatabase) {
  return db.getAllAsync<ContributionWithMember>(
    `SELECT contributions.*, members.name AS member_name
     FROM contributions
     LEFT JOIN members ON members.id = contributions.member_id AND members.project_id = contributions.project_id
     WHERE contributions.project_id = 1
     ORDER BY contributed_at DESC, contributions.id DESC`,
  );
}

export async function getExpenses(db: SQLiteDatabase) {
  return db.getAllAsync<ExpenseWithMaterial>(
    `SELECT expenses.*, materials.name AS material_name
     FROM expenses
     LEFT JOIN materials ON materials.id = expenses.material_id AND materials.project_id = expenses.project_id
     WHERE expenses.project_id = 1
     ORDER BY spent_at DESC, expenses.id DESC`,
  );
}

export async function getFinancialSummary(db: SQLiteDatabase): Promise<FinancialSummary> {
  const [contributions, expenses] = await Promise.all([getContributions(db), getExpenses(db)]);
  const contributionTotal = contributions.reduce((sum, item) => sum + item.amount_cents, 0);
  const expenseTotal = expenses.reduce((sum, item) => sum + item.amount_cents, 0);
  return {
    contributions,
    expenses,
    contribution_total_cents: contributionTotal,
    expense_total_cents: expenseTotal,
    balance_cents: contributionTotal - expenseTotal,
  };
}

export async function updateTaskStatus(db: SQLiteDatabase, taskId: number, status: TaskStatus) {
  await db.runAsync(
    `UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND project_id = 1`,
    status,
    taskId,
  );
}

export async function updateMaterialPurchased(
  db: SQLiteDatabase,
  materialId: number,
  purchased: boolean,
) {
  await db.runAsync(
    `UPDATE materials SET purchased = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND project_id = 1`,
    purchased ? 1 : 0,
    materialId,
  );
}

export async function addQuickTask(db: SQLiteDatabase) {
  const firstStage = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM stages WHERE project_id = 1 ORDER BY sort_order ASC LIMIT 1',
  );
  const firstMember = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM members WHERE project_id = 1 ORDER BY id ASC LIMIT 1',
  );
  await db.runAsync(
    `INSERT INTO tasks (project_id, stage_id, assigned_member_id, title, status, priority)
     VALUES (1, ?, ?, ?, 'todo', 'medium')`,
    firstStage?.id ?? null,
    firstMember?.id ?? null,
    'New thesis task',
  );
}

export async function addQuickMaterial(db: SQLiteDatabase) {
  await db.runAsync(
    `INSERT INTO materials (project_id, name, quantity, estimated_cost_cents, purchased)
     VALUES (1, ?, ?, ?, 0)`,
    'New project material',
    '1 item',
    0,
  );
}

export async function addQuickMember(db: SQLiteDatabase) {
  await db.runAsync(
    `INSERT INTO members (project_id, name, role, responsibility, initials, color)
     VALUES (1, ?, ?, ?, ?, ?)`,
    'New member',
    'Contributor',
    'Shared project responsibility',
    'NM',
    '#8A7CF8',
  );
}

export type TaskFilter = 'all' | 'in_progress' | 'done';

export function filterTasks(tasks: TaskWithRelations[], filter: TaskFilter) {
  if (filter === 'all') return tasks;
  return tasks.filter((task) => task.status === filter);
}

export function formatTaskStatus(status: TaskStatus) {
  return status === 'in_progress' ? 'In progress' : status === 'done' ? 'Done' : 'To do';
}

export function formatPriority(priority: TaskPriority) {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

export function formatDueDate(value: string | null) {
  if (!value) return 'No due date';
  const date = new Date(`${value}T00:00:00`);
  const today = new Date('2026-12-06T00:00:00');
  const tomorrow = new Date('2026-12-07T00:00:00');
  if (date.getTime() === today.getTime()) return 'Today';
  if (date.getTime() === tomorrow.getTime()) return 'Tomorrow';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatDateLabel(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
