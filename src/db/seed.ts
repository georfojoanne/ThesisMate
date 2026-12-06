import type { SQLiteDatabase } from 'expo-sqlite';

import { materials, members, stages, tasks } from '@/constants/thesismate-data';

const INITIALIZED_KEY = 'database_initialized';

const statusMap = {
  'To do': 'todo',
  'In progress': 'in_progress',
  Done: 'done',
} as const;

const priorityMap = {
  Low: 'low',
  Medium: 'medium',
  High: 'high',
} as const;

const seedTaskDates: Record<string, string> = {
  Today: '2026-12-06',
  Tomorrow: '2026-12-07',
  'Dec 10': '2026-12-10',
  'Dec 12': '2026-12-12',
  'Dec 14': '2026-12-14',
};

const projectId = 1;

export async function isDatabaseInitialized(db: SQLiteDatabase) {
  const marker = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_meta WHERE key = ?',
    INITIALIZED_KEY,
  );
  return marker?.value === '1';
}

export async function seedInitialData(db: SQLiteDatabase) {
  const counts = await db.getAllAsync<{ table_name: string; row_count: number }>(
    `SELECT 'projects' AS table_name, COUNT(*) AS row_count FROM projects
     UNION ALL SELECT 'members', COUNT(*) FROM members
     UNION ALL SELECT 'stages', COUNT(*) FROM stages
     UNION ALL SELECT 'tasks', COUNT(*) FROM tasks
     UNION ALL SELECT 'materials', COUNT(*) FROM materials
     UNION ALL SELECT 'contributions', COUNT(*) FROM contributions
     UNION ALL SELECT 'expenses', COUNT(*) FROM expenses`,
  );

  const hasAnyData = counts.some((row) => row.row_count > 0);
  if (hasAnyData) {
    throw new Error(
      'ThesisMate database initialization is incomplete: records exist but the initialization marker is missing. Existing data was not changed. Restore the database or inspect it before continuing.',
    );
  }

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO projects (id, name, description, due_date)
       VALUES (?, ?, ?, ?)`,
      projectId,
      'Smart Campus Companion',
      'A capstone thesis project for a smarter campus experience.',
      '2027-04-18',
    );

    const memberIds = new Map<string, number>();
    for (const member of members) {
      const result = await db.runAsync(
        `INSERT INTO members (project_id, name, role, responsibility, initials, color)
         VALUES (?, ?, ?, ?, ?, ?)`,
        projectId,
        member.name,
        member.role,
        member.responsibility,
        member.initials,
        member.color,
      );
      memberIds.set(member.initials, result.lastInsertRowId);
    }

    const stageIds = new Map<string, number>();
    for (const [index, stage] of stages.entries()) {
      const result = await db.runAsync(
        `INSERT INTO stages (project_id, title, subtitle, sort_order, color, icon)
         VALUES (?, ?, ?, ?, ?, ?)`,
        projectId,
        stage.title,
        stage.subtitle,
        index,
        stage.color,
        stage.icon,
      );
      stageIds.set(stage.title, result.lastInsertRowId);
    }

    for (const task of tasks) {
      await db.runAsync(
        `INSERT INTO tasks (
          project_id, stage_id, assigned_member_id, title, due_date, status, priority
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        projectId,
        stageIds.get(task.stage) ?? null,
        memberIds.get(task.member) ?? null,
        task.title,
        seedTaskDates[task.due] ?? null,
        statusMap[task.status as keyof typeof statusMap],
        priorityMap[task.priority as keyof typeof priorityMap],
      );
    }

    const materialIds = new Map<string, number>();
    for (const material of materials) {
      const quantityValue = Number.parseFloat(material.quantity) || 1;
      const estimatedCostCents = Math.round(material.cost * 100);
      const unitCostCents = Math.round(estimatedCostCents / quantityValue);
      const result = await db.runAsync(
        `INSERT INTO materials (
          project_id, name, quantity, quantity_value, unit, unit_cost_cents,
          estimated_cost_cents, purchased
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        projectId,
        material.name,
        material.quantity,
        quantityValue,
        material.unit,
        unitCostCents,
        estimatedCostCents,
        material.purchased ? 1 : 0,
      );
      materialIds.set(material.name, result.lastInsertRowId);
    }

    const averyId = memberIds.get('AM');
    const jordanId = memberIds.get('JL');
    const rileyId = memberIds.get('RK');
    const samId = memberIds.get('SC');

    await db.runAsync(
      `INSERT INTO contributions (project_id, member_id, amount_cents, contributed_at, note)
       VALUES (?, ?, ?, ?, ?)`,
      projectId,
      averyId ?? null,
      150000,
      '2026-12-06',
      'Initial group contribution',
    );
    await db.runAsync(
      `INSERT INTO contributions (project_id, member_id, amount_cents, contributed_at, note)
       VALUES (?, ?, ?, ?, ?)`,
      projectId,
      jordanId ?? null,
      150000,
      '2026-12-03',
      'Initial group contribution',
    );
    await db.runAsync(
      `INSERT INTO contributions (project_id, member_id, amount_cents, contributed_at, note)
       VALUES (?, ?, ?, ?, ?)`,
      projectId,
      rileyId ?? null,
      150000,
      '2026-12-01',
      'Initial group contribution',
    );
    await db.runAsync(
      `INSERT INTO contributions (project_id, member_id, amount_cents, contributed_at, note)
       VALUES (?, ?, ?, ?, ?)`,
      projectId,
      samId ?? null,
      150000,
      '2026-11-28',
      'Initial group contribution',
    );

    await db.runAsync(
      `INSERT INTO expenses (project_id, material_id, description, amount_cents, spent_at)
       VALUES (?, ?, ?, ?, ?)`,
      projectId,
      materialIds.get('Printing credits') ?? null,
      'Printing credits',
      60000,
      '2026-12-05',
    );
    await db.runAsync(
      `INSERT INTO expenses (project_id, material_id, description, amount_cents, spent_at)
       VALUES (?, ?, ?, ?, ?)`,
      projectId,
      materialIds.get('Poster board') ?? null,
      'Poster board',
      22500,
      '2026-12-01',
    );
    await db.runAsync(
      `INSERT INTO expenses (project_id, material_id, description, amount_cents, spent_at)
       VALUES (?, ?, ?, ?, ?)`,
      projectId,
      materialIds.get('A4 bond paper') ?? null,
      'A4 bond paper',
      34000,
      '2026-11-29',
    );
    await db.runAsync(
      `INSERT INTO expenses (project_id, material_id, description, amount_cents, spent_at)
       VALUES (?, ?, ?, ?, ?)`,
      projectId,
      materialIds.get('USB flash drive') ?? null,
      'USB flash drives',
      78000,
      '2026-11-28',
    );
    await db.runAsync(
      `INSERT INTO expenses (project_id, material_id, description, amount_cents, spent_at, note)
       VALUES (?, ?, ?, ?, ?, ?)`,
      projectId,
      null,
      'Presentation and documentation supplies',
      155500,
      '2026-11-27',
      'Opening sample expense from the original project summary',
    );

    await db.runAsync(
      'INSERT INTO app_meta (key, value) VALUES (?, ?)',
      INITIALIZED_KEY,
      '1',
    );
  });
}
