import * as SQLite from 'expo-sqlite';

import { migrateDatabase } from '@/db/migrations';
import { isDatabaseInitialized, seedInitialData } from '@/db/seed';

const DATABASE_NAME = 'thesismate.db';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function openAndInitializeDatabase() {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);

  await db.execAsync(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
  `);

  await migrateDatabase(db);

  const initialized = await isDatabaseInitialized(db);
  const projectCount = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM projects',
  );

  if (!initialized) {
    if ((projectCount?.count ?? 0) > 0) {
      throw new Error(
        'ThesisMate found a project without a completed initialization marker. Existing data was not changed. Please inspect or restore the local database before continuing.',
      );
    }

    await seedInitialData(db);
  }

  const finalProjectCount = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM projects',
  );
  if ((finalProjectCount?.count ?? 0) !== 1) {
    throw new Error(
      'ThesisMate requires exactly one project, but the local database is inconsistent. Existing data was not changed. Please inspect or restore the local database before continuing.',
    );
  }

  return db;
}

export function initializeDatabase() {
  if (!databasePromise) {
    databasePromise = openAndInitializeDatabase().catch((error) => {
      databasePromise = null;
      throw error;
    });
  }

  return databasePromise;
}

export type ThesisMateDatabase = Awaited<ReturnType<typeof initializeDatabase>>;
