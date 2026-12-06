import { useCallback, useEffect, useState } from 'react';

import { useDatabase, useDatabaseSync } from '@/components/thesismate/database-provider';
import {
  addQuickMember,
  createTask,
  createMaterial,
  deleteMaterial,
  deleteTask,
  getMaterials,
  getFinancialSummary,
  getMembers,
  getProject,
  getProjectProgress,
  getStagesWithProgress,
  getTasks,
  updateMaterialPurchased,
  updateMaterial,
  updateTask,
  updateTaskStatus,
} from '@/db/queries';
import type { MaterialRow, MemberRow, ProjectRow, TaskStatus } from '@/db/types';
import type { FinancialSummary, MaterialMutationInput, StageWithProgress, TaskMutationInput, TaskWithRelations } from '@/db/queries';

type ProjectData = {
  project: ProjectRow | null;
  members: MemberRow[];
  stages: StageWithProgress[];
  tasks: TaskWithRelations[];
  materials: MaterialRow[];
  progress: { total_tasks: number; completed_tasks: number; progress: number };
  financial: FinancialSummary;
};

const emptyData: ProjectData = {
  project: null,
  members: [],
  stages: [],
  tasks: [],
  materials: [],
  progress: { total_tasks: 0, completed_tasks: 0, progress: 0 },
  financial: { contributions: [], expenses: [], contribution_total_cents: 0, expense_total_cents: 0, balance_cents: 0 },
};

export function useProjectData() {
  const db = useDatabase();
  const { dataVersion, notifyDataChanged } = useDatabaseSync();
  const [data, setData] = useState<ProjectData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const loadRecords = useCallback(async () => {
    const [project, members, stages, tasks, materials, progress, financial] = await Promise.all([
      getProject(db),
      getMembers(db),
      getStagesWithProgress(db),
      getTasks(db),
      getMaterials(db),
      getProjectProgress(db),
      getFinancialSummary(db),
    ]);
    return { project, members, stages, tasks, materials, progress, financial };
  }, [db]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setData(await loadRecords());
      setError(null);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause : new Error(String(cause)));
    } finally {
      setLoading(false);
    }
  }, [loadRecords]);

  useEffect(() => {
    let mounted = true;
    loadRecords()
      .then((records) => {
        if (mounted) {
          setData(records);
          setError(null);
          setLoading(false);
        }
      })
      .catch((cause: unknown) => {
        if (mounted) {
          setError(cause instanceof Error ? cause : new Error(String(cause)));
          setLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, [loadRecords, dataVersion]);

  const setTaskStatus = useCallback(
    async (taskId: number, status: TaskStatus) => {
      await updateTaskStatus(db, taskId, status);
      notifyDataChanged();
    },
    [db, notifyDataChanged],
  );

  const setMaterialPurchased = useCallback(
    async (materialId: number, purchased: boolean) => {
      await updateMaterialPurchased(db, materialId, purchased);
      notifyDataChanged();
    },
    [db, notifyDataChanged],
  );

  const createProjectMaterial = useCallback(async (input: MaterialMutationInput) => {
    await createMaterial(db, input);
    notifyDataChanged();
  }, [db, notifyDataChanged]);

  const updateProjectMaterial = useCallback(async (materialId: number, input: MaterialMutationInput) => {
    await updateMaterial(db, materialId, input);
    notifyDataChanged();
  }, [db, notifyDataChanged]);

  const deleteProjectMaterial = useCallback(async (materialId: number) => {
    await deleteMaterial(db, materialId);
    notifyDataChanged();
  }, [db, notifyDataChanged]);

  const createProjectTask = useCallback(async (input: TaskMutationInput) => {
    await createTask(db, input);
    notifyDataChanged();
  }, [db, notifyDataChanged]);

  const updateProjectTask = useCallback(async (taskId: number, input: TaskMutationInput) => {
    await updateTask(db, taskId, input);
    notifyDataChanged();
  }, [db, notifyDataChanged]);

  const deleteProjectTask = useCallback(async (taskId: number) => {
    await deleteTask(db, taskId);
    notifyDataChanged();
  }, [db, notifyDataChanged]);

  const createQuickMember = useCallback(async () => {
    await addQuickMember(db);
    notifyDataChanged();
  }, [db, notifyDataChanged]);

  return {
    ...data,
    loading,
    error,
    refresh,
    setTaskStatus,
    setMaterialPurchased,
    createProjectTask,
    updateProjectTask,
    deleteProjectTask,
    createProjectMaterial,
    updateProjectMaterial,
    deleteProjectMaterial,
    createQuickMember,
  };
}
