import type { SQLiteDatabase } from 'expo-sqlite';

export const CURRENT_SCHEMA_VERSION = 3;

const REQUIRED_TABLES = [
  'app_meta',
  'projects',
  'members',
  'stages',
  'tasks',
  'materials',
  'contributions',
  'expenses',
] as const;

export async function migrateDatabase(db: SQLiteDatabase) {
  const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `This database uses schema version ${currentVersion}, but this app supports version ${CURRENT_SCHEMA_VERSION}. Please update ThesisMate.`,
    );
  }

  if (currentVersion === 0) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS app_meta (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS projects (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          name TEXT NOT NULL,
          description TEXT,
          due_date TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS members (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          project_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          role TEXT NOT NULL,
          responsibility TEXT NOT NULL,
          initials TEXT NOT NULL,
          color TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
          UNIQUE (project_id, id)
        );

        CREATE TABLE IF NOT EXISTS stages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          project_id INTEGER NOT NULL,
          title TEXT NOT NULL,
          subtitle TEXT,
          sort_order INTEGER NOT NULL,
          color TEXT NOT NULL,
          icon TEXT NOT NULL,
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
          UNIQUE (project_id, id),
          UNIQUE (project_id, sort_order)
        );

        CREATE TABLE IF NOT EXISTS tasks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          project_id INTEGER NOT NULL,
          stage_id INTEGER,
          assigned_member_id INTEGER,
          title TEXT NOT NULL,
          due_date TEXT,
          status TEXT NOT NULL DEFAULT 'todo'
            CHECK (status IN ('todo', 'in_progress', 'done')),
          priority TEXT NOT NULL DEFAULT 'medium'
            CHECK (priority IN ('low', 'medium', 'high')),
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
          FOREIGN KEY (stage_id) REFERENCES stages(id) ON DELETE SET NULL,
          FOREIGN KEY (assigned_member_id) REFERENCES members(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS materials (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          project_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          quantity TEXT NOT NULL,
          estimated_cost_cents INTEGER NOT NULL DEFAULT 0
            CHECK (estimated_cost_cents >= 0),
          purchased INTEGER NOT NULL DEFAULT 0 CHECK (purchased IN (0, 1)),
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS contributions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          project_id INTEGER NOT NULL,
          member_id INTEGER,
          amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
          contributed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          note TEXT,
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
          FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS expenses (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          project_id INTEGER NOT NULL,
          material_id INTEGER,
          description TEXT NOT NULL,
          amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
          spent_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          note TEXT,
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
          FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE SET NULL
        );

        CREATE INDEX IF NOT EXISTS idx_members_project ON members(project_id);
        CREATE INDEX IF NOT EXISTS idx_stages_project ON stages(project_id, sort_order);
        CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
        CREATE INDEX IF NOT EXISTS idx_tasks_stage ON tasks(stage_id);
        CREATE INDEX IF NOT EXISTS idx_tasks_member ON tasks(assigned_member_id);
        CREATE INDEX IF NOT EXISTS idx_materials_project ON materials(project_id);
        CREATE INDEX IF NOT EXISTS idx_contributions_project ON contributions(project_id);
        CREATE INDEX IF NOT EXISTS idx_expenses_project ON expenses(project_id);

        CREATE TRIGGER IF NOT EXISTS validate_task_stage_project_insert
        BEFORE INSERT ON tasks
        WHEN NEW.stage_id IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM stages
            WHERE stages.id = NEW.stage_id AND stages.project_id = NEW.project_id
          )
        BEGIN
          SELECT RAISE(ABORT, 'Task stage must belong to the same project');
        END;

        CREATE TRIGGER IF NOT EXISTS validate_task_member_project_insert
        BEFORE INSERT ON tasks
        WHEN NEW.assigned_member_id IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM members
            WHERE members.id = NEW.assigned_member_id AND members.project_id = NEW.project_id
          )
        BEGIN
          SELECT RAISE(ABORT, 'Task member must belong to the same project');
        END;

        CREATE TRIGGER IF NOT EXISTS validate_task_project_update
        BEFORE UPDATE OF project_id, stage_id, assigned_member_id ON tasks
        BEGIN
          SELECT RAISE(ABORT, 'Task stage must belong to the same project')
          WHERE NEW.stage_id IS NOT NULL
            AND NOT EXISTS (
              SELECT 1 FROM stages
              WHERE stages.id = NEW.stage_id AND stages.project_id = NEW.project_id
            );
          SELECT RAISE(ABORT, 'Task member must belong to the same project')
          WHERE NEW.assigned_member_id IS NOT NULL
            AND NOT EXISTS (
              SELECT 1 FROM members
              WHERE members.id = NEW.assigned_member_id AND members.project_id = NEW.project_id
            );
        END;

        CREATE TRIGGER IF NOT EXISTS validate_expense_material_project_insert
        BEFORE INSERT ON expenses
        WHEN NEW.material_id IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM materials
            WHERE materials.id = NEW.material_id AND materials.project_id = NEW.project_id
          )
        BEGIN
          SELECT RAISE(ABORT, 'Expense material must belong to the same project');
        END;

        CREATE TRIGGER IF NOT EXISTS validate_expense_material_project_update
        BEFORE UPDATE OF project_id, material_id ON expenses
        WHEN NEW.material_id IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM materials
            WHERE materials.id = NEW.material_id AND materials.project_id = NEW.project_id
          )
        BEGIN
          SELECT RAISE(ABORT, 'Expense material must belong to the same project');
        END;

        PRAGMA user_version = 1;
      `);
    });
    currentVersion = 1;
  }

  if (currentVersion < 2) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        ALTER TABLE materials ADD COLUMN quantity_value REAL NOT NULL DEFAULT 1
          CHECK (quantity_value > 0);
        ALTER TABLE materials ADD COLUMN unit_cost_cents INTEGER NOT NULL DEFAULT 0
          CHECK (unit_cost_cents >= 0);

        UPDATE materials
        SET unit_cost_cents = estimated_cost_cents
        WHERE unit_cost_cents = 0 AND estimated_cost_cents > 0;
      `);

      const legacyMaterials = await db.getAllAsync<{
        id: number;
        quantity: string;
        estimated_cost_cents: number;
      }>('SELECT id, quantity, estimated_cost_cents FROM materials');

      for (const material of legacyMaterials) {
        const parsedQuantity = Number.parseFloat(material.quantity);
        const quantityValue = Number.isFinite(parsedQuantity) && parsedQuantity > 0 ? parsedQuantity : 1;
        const unitCostCents = Math.round(material.estimated_cost_cents / quantityValue);
        await db.runAsync(
          `UPDATE materials
           SET quantity_value = ?, unit_cost_cents = ?
           WHERE id = ?`,
          quantityValue,
          unitCostCents,
          material.id,
        );
      }

      await db.execAsync('PRAGMA user_version = 2;');
    });
    currentVersion = 2;
  }

  if (currentVersion < 3) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        ALTER TABLE materials ADD COLUMN unit TEXT NOT NULL DEFAULT 'Piece';
        PRAGMA user_version = 3;
      `);
    });
    currentVersion = 3;
  }

  const tableRows = await db.getAllAsync<{ name: string }>(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (${REQUIRED_TABLES.map(() => '?').join(', ')})`,
    ...REQUIRED_TABLES,
  );
  const actualTables = new Set(tableRows.map((row) => row.name));
  const missingTables = REQUIRED_TABLES.filter((table) => !actualTables.has(table));

  if (missingTables.length > 0) {
    throw new Error(
      `ThesisMate database is incomplete. Missing tables: ${missingTables.join(', ')}. Close and reopen the app, or reinstall the app if this is a development database.`,
    );
  }
}
