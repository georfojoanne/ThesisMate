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

export type TaskMutationInput = {
  title: string;
  priority: TaskPriority;
  dueDate: string | null;
  stageId: number | null;
  assignedMemberId: number | null;
  status: TaskStatus;
};

export type MaterialMutationInput = {
  name: string;
  quantityValue: number;
  unit: string;
  unitCostCents: number;
};

export type ContributionMutationInput = {
  memberId: number | null;
  amountCents: number;
  contributedAt: string;
  note: string | null;
};

export type ExpenseMutationInput = {
  description: string;
  amountCents: number;
  spentAt: string;
  materialId: number | null;
  note: string | null;
};

export type MemberMutationInput = {
  name: string;
  role: string;
  responsibility: string;
  color: string;
};

export const MATERIAL_UNITS = [
  'Piece',
  'Ream',
  'Pack',
  'Box',
  'Set',
  'Roll',
  'Bottle',
  'Meter',
  'Kilometer',
  'Gram',
  'Kilogram',
  'Milliliter',
  'Liter',
  'Page',
  'Other',
] as const;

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
    `SELECT
       id, project_id, name, quantity, quantity_value, unit, unit_cost_cents,
       CAST(ROUND(quantity_value * unit_cost_cents) AS INTEGER) AS estimated_cost_cents,
       purchased, created_at, updated_at
     FROM materials
     WHERE project_id = 1
     ORDER BY id ASC`,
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

function validateDate(value: string, label: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`${label} must use YYYY-MM-DD format.`);
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new Error(`Enter a valid ${label.toLowerCase()}.`);
  }
}

function normalizeContributionInput(input: ContributionMutationInput) {
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    throw new Error('Contribution amount must be greater than zero.');
  }
  const contributedAt = input.contributedAt.trim();
  validateDate(contributedAt, 'Contribution date');
  return { ...input, contributedAt, note: input.note?.trim() || null };
}

function normalizeExpenseInput(input: ExpenseMutationInput) {
  const description = input.description.trim();
  if (!description) throw new Error('Expense description is required.');
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    throw new Error('Expense amount must be greater than zero.');
  }
  const spentAt = input.spentAt.trim();
  validateDate(spentAt, 'Expense date');
  return { ...input, description, spentAt, note: input.note?.trim() || null };
}

export async function createContribution(db: SQLiteDatabase, input: ContributionMutationInput) {
  const contribution = normalizeContributionInput(input);
  const result = await db.runAsync(
    `INSERT INTO contributions (project_id, member_id, amount_cents, contributed_at, note)
     SELECT 1, ?, ?, ?, ?
     WHERE ? IS NULL OR EXISTS (SELECT 1 FROM members WHERE id = ? AND project_id = 1)`,
    contribution.memberId,
    contribution.amountCents,
    contribution.contributedAt,
    contribution.note,
    contribution.memberId,
    contribution.memberId,
  );
  if (result.changes === 0) throw new Error('Choose a member from this project.');
  return result.lastInsertRowId;
}

export async function updateContribution(db: SQLiteDatabase, contributionId: number, input: ContributionMutationInput) {
  const contribution = normalizeContributionInput(input);
  const result = await db.runAsync(
    `UPDATE contributions
     SET member_id = ?, amount_cents = ?, contributed_at = ?, note = ?
     WHERE id = ? AND project_id = 1
       AND (? IS NULL OR EXISTS (SELECT 1 FROM members WHERE id = ? AND project_id = 1))`,
    contribution.memberId,
    contribution.amountCents,
    contribution.contributedAt,
    contribution.note,
    contributionId,
    contribution.memberId,
    contribution.memberId,
  );
  if (result.changes === 0) throw new Error('The contribution could not be found or updated.');
}

export async function deleteContribution(db: SQLiteDatabase, contributionId: number) {
  const result = await db.runAsync('DELETE FROM contributions WHERE id = ? AND project_id = 1', contributionId);
  if (result.changes === 0) throw new Error('The contribution could not be found or deleted.');
}

export async function createExpense(db: SQLiteDatabase, input: ExpenseMutationInput) {
  const expense = normalizeExpenseInput(input);
  const result = await db.runAsync(
    `INSERT INTO expenses (project_id, material_id, description, amount_cents, spent_at, note)
     SELECT 1, ?, ?, ?, ?, ?
     WHERE ? IS NULL OR EXISTS (SELECT 1 FROM materials WHERE id = ? AND project_id = 1)`,
    expense.materialId,
    expense.description,
    expense.amountCents,
    expense.spentAt,
    expense.note,
    expense.materialId,
    expense.materialId,
  );
  if (result.changes === 0) throw new Error('Choose a material from this project.');
  return result.lastInsertRowId;
}

export async function updateExpense(db: SQLiteDatabase, expenseId: number, input: ExpenseMutationInput) {
  const expense = normalizeExpenseInput(input);
  const result = await db.runAsync(
    `UPDATE expenses
     SET material_id = ?, description = ?, amount_cents = ?, spent_at = ?, note = ?
     WHERE id = ? AND project_id = 1
       AND (? IS NULL OR EXISTS (SELECT 1 FROM materials WHERE id = ? AND project_id = 1))`,
    expense.materialId,
    expense.description,
    expense.amountCents,
    expense.spentAt,
    expense.note,
    expenseId,
    expense.materialId,
    expense.materialId,
  );
  if (result.changes === 0) throw new Error('The expense could not be found or updated.');
}

export async function deleteExpense(db: SQLiteDatabase, expenseId: number) {
  const result = await db.runAsync('DELETE FROM expenses WHERE id = ? AND project_id = 1', expenseId);
  if (result.changes === 0) throw new Error('The expense could not be found or deleted.');
}

export async function updateTaskStatus(db: SQLiteDatabase, taskId: number, status: TaskStatus) {
  await db.runAsync(
    `UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND project_id = 1`,
    status,
    taskId,
  );
}

function normalizeTaskInput(input: TaskMutationInput) {
  const title = input.title.trim();
  if (!title) {
    throw new Error('Task title is required.');
  }
  if (!['low', 'medium', 'high'].includes(input.priority)) {
    throw new Error('Choose a valid task priority.');
  }
  if (!['todo', 'in_progress', 'done'].includes(input.status)) {
    throw new Error('Choose a valid task status.');
  }

  const dueDate = input.dueDate?.trim() ?? '';
  if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    throw new Error('Due date must use YYYY-MM-DD format.');
  }
  if (dueDate) {
    const parsed = new Date(`${dueDate}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dueDate) {
      throw new Error('Enter a valid calendar date.');
    }
  }

  return { ...input, title, dueDate: dueDate || null };
}

export async function createTask(db: SQLiteDatabase, input: TaskMutationInput) {
  const task = normalizeTaskInput(input);
  const result = await db.runAsync(
    `INSERT INTO tasks (
      project_id, stage_id, assigned_member_id, title, due_date, status, priority
    ) VALUES (1, ?, ?, ?, ?, ?, ?)`,
    task.stageId,
    task.assignedMemberId,
    task.title,
    task.dueDate,
    task.status,
    task.priority,
  );
  return result.lastInsertRowId;
}

export async function updateTask(db: SQLiteDatabase, taskId: number, input: TaskMutationInput) {
  const task = normalizeTaskInput(input);
  const result = await db.runAsync(
    `UPDATE tasks
     SET stage_id = ?, assigned_member_id = ?, title = ?, due_date = ?, status = ?,
         priority = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND project_id = 1`,
    task.stageId,
    task.assignedMemberId,
    task.title,
    task.dueDate,
    task.status,
    task.priority,
    taskId,
  );
  if (result.changes === 0) {
    throw new Error('The task could not be found or updated.');
  }
}

export async function deleteTask(db: SQLiteDatabase, taskId: number) {
  const result = await db.runAsync(
    'DELETE FROM tasks WHERE id = ? AND project_id = 1',
    taskId,
  );
  if (result.changes === 0) {
    throw new Error('The task could not be found or deleted.');
  }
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

function normalizeMaterialInput(input: MaterialMutationInput) {
  const name = input.name.trim();
  if (!name) {
    throw new Error('Material name is required.');
  }
  if (!Number.isFinite(input.quantityValue) || input.quantityValue <= 0) {
    throw new Error('Quantity must be greater than zero.');
  }
  const unit = input.unit.trim();
  if (!unit) {
    throw new Error('Unit of measurement is required.');
  }
  if (!Number.isInteger(input.unitCostCents) || input.unitCostCents < 0) {
    throw new Error('Unit cost must be zero or greater.');
  }

  return {
    name,
    quantityValue: input.quantityValue,
    unit,
    unitCostCents: input.unitCostCents,
    estimatedCostCents: Math.round(input.quantityValue * input.unitCostCents),
  };
}

export async function createMaterial(db: SQLiteDatabase, input: MaterialMutationInput) {
  const material = normalizeMaterialInput(input);
  const result = await db.runAsync(
    `INSERT INTO materials (
      project_id, name, quantity, quantity_value, unit, unit_cost_cents,
      estimated_cost_cents, purchased
    ) VALUES (1, ?, ?, ?, ?, ?, ?, 0)`,
    material.name,
    String(material.quantityValue),
    material.quantityValue,
    material.unit,
    material.unitCostCents,
    material.estimatedCostCents,
  );
  return result.lastInsertRowId;
}

export async function updateMaterial(
  db: SQLiteDatabase,
  materialId: number,
  input: MaterialMutationInput,
) {
  const material = normalizeMaterialInput(input);
  const result = await db.runAsync(
    `UPDATE materials
     SET name = ?, quantity = ?, quantity_value = ?, unit = ?, unit_cost_cents = ?,
         estimated_cost_cents = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND project_id = 1`,
    material.name,
    String(material.quantityValue),
    material.quantityValue,
    material.unit,
    material.unitCostCents,
    material.estimatedCostCents,
    materialId,
  );
  if (result.changes === 0) {
    throw new Error('The material could not be found or updated.');
  }
}

export async function deleteMaterial(db: SQLiteDatabase, materialId: number) {
  const result = await db.runAsync(
    'DELETE FROM materials WHERE id = ? AND project_id = 1',
    materialId,
  );
  if (result.changes === 0) {
    throw new Error('The material could not be found or deleted.');
  }
}

export function getMemberInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function normalizeMemberInput(input: MemberMutationInput) {
  const name = input.name.trim();
  if (!name) throw new Error('Member name is required.');
  const role = input.role.trim() || 'Member';
  const responsibility = input.responsibility.trim() || 'Shared project responsibility';
  if (!/^#[0-9A-Fa-f]{6}$/.test(input.color)) throw new Error('Choose a valid member color.');
  return { name, role, responsibility, color: input.color, initials: getMemberInitials(name) };
}

export async function createMember(db: SQLiteDatabase, input: MemberMutationInput) {
  const member = normalizeMemberInput(input);
  const result = await db.runAsync(
    `INSERT INTO members (project_id, name, role, responsibility, initials, color)
     VALUES (1, ?, ?, ?, ?, ?)`,
    member.name,
    member.role,
    member.responsibility,
    member.initials,
    member.color,
  );
  return result.lastInsertRowId;
}

export async function updateMember(db: SQLiteDatabase, memberId: number, input: MemberMutationInput) {
  const member = normalizeMemberInput(input);
  const result = await db.runAsync(
    `UPDATE members
     SET name = ?, role = ?, responsibility = ?, initials = ?, color = ?
     WHERE id = ? AND project_id = 1`,
    member.name,
    member.role,
    member.responsibility,
    member.initials,
    member.color,
    memberId,
  );
  if (result.changes === 0) throw new Error('The member could not be found or updated.');
}

export async function deleteMember(db: SQLiteDatabase, memberId: number) {
  const result = await db.runAsync('DELETE FROM members WHERE id = ? AND project_id = 1', memberId);
  if (result.changes === 0) throw new Error('The member could not be found or deleted.');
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
