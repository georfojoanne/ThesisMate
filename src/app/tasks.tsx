import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';

import { Brand } from '@/constants/theme';
import { Avatar, Card, DataState, Header, Screen, SectionTitle, StatusPill, useAppColors } from '@/components/thesismate/ui';
import { filterTasks, formatPriority, formatTaskStatus, type TaskFilter } from '@/db/queries';
import type { TaskStatus } from '@/db/types';
import { useProjectData } from '@/hooks/use-project-data';

const nextStatus: Record<TaskStatus, TaskStatus> = { todo: 'in_progress', in_progress: 'done', done: 'todo' };

export default function TasksScreen() {
  const colors = useAppColors();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const { tasks, loading, error, refresh, setTaskStatus, createQuickTask } = useProjectData();
  const visibleTasks = filterTasks(tasks, filter);
  const inProgressCount = tasks.filter((task) => task.status === 'in_progress').length;
  const doneCount = tasks.filter((task) => task.status === 'done').length;

  return (
    <Screen>
      <Header title="Tasks" subtitle="Stay on top of the little steps that make progress." action={<Pressable onPress={() => void createQuickTask()} style={localStyles.add}><Ionicons name="add" size={23} color="#FFFFFF" /></Pressable>} />
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        <View style={localStyles.filters}>
          <FilterButton label={`All tasks · ${tasks.length}`} active={filter === 'all'} onPress={() => setFilter('all')} />
          <FilterButton label={`In progress · ${inProgressCount}`} active={filter === 'in_progress'} onPress={() => setFilter('in_progress')} />
          <FilterButton label={`Done · ${doneCount}`} active={filter === 'done'} onPress={() => setFilter('done')} />
        </View>
        <SectionTitle title="All tasks" action="Sort by due date" />
        {visibleTasks.map((task) => {
          const isDone = task.status === 'done';
          const tone = isDone ? 'success' : task.status === 'in_progress' ? 'primary' : 'neutral';
          return (
            <Card key={task.id} style={localStyles.card}>
              <View style={localStyles.cardTop}>
                <Pressable onPress={() => void setTaskStatus(task.id, nextStatus[task.status])} style={[localStyles.check, isDone && localStyles.checked]}>
                  {isDone && <Ionicons name="checkmark" size={15} color="#FFFFFF" />}
                </Pressable>
                <View style={localStyles.copy}>
                  <Text style={[localStyles.title, { color: colors.text }]}>{task.title}</Text>
                  <Text style={[localStyles.meta, { color: colors.textSecondary }]}>{task.stage_title ?? 'Unstaged'} · {task.due_date ?? 'No due date'}</Text>
                </View>
                {task.member_initials && <Avatar initials={task.member_initials} color={task.member_color ?? Brand.primary} size={31} />}
              </View>
              <View style={localStyles.bottom}>
                <StatusPill label={formatTaskStatus(task.status)} tone={tone} />
                <Text style={[localStyles.priority, { color: task.priority === 'high' ? Brand.coral : colors.textSecondary }]}>{formatPriority(task.priority)} priority</Text>
              </View>
            </Card>
          );
        })}
        {visibleTasks.length === 0 && <Text style={[localStyles.noResults, { color: colors.textSecondary }]}>No tasks match this filter.</Text>}
      </DataState>
    </Screen>
  );
}

function FilterButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress}><StatusPill label={label} tone={active ? 'primary' : 'neutral'} /></Pressable>;
}

const localStyles = StyleSheet.create({
  add: { width: 40, height: 40, borderRadius: 14, backgroundColor: Brand.primary, alignItems: 'center', justifyContent: 'center' },
  filters: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  card: { marginBottom: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  check: { width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, borderColor: '#C7CCDA', alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  checked: { backgroundColor: Brand.mint, borderColor: Brand.mint },
  copy: { flex: 1 },
  title: { fontSize: 14, fontWeight: '800' },
  meta: { fontSize: 12, marginTop: 4 },
  bottom: { flexDirection: 'row', alignItems: 'center', marginTop: 13, paddingLeft: 35 },
  priority: { fontSize: 11, fontWeight: '700', marginLeft: 10 },
  noResults: { fontSize: 13, textAlign: 'center', paddingVertical: 24 },
});
