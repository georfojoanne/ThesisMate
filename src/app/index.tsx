import { Ionicons } from '@expo/vector-icons';
import { Text, View, StyleSheet } from 'react-native';

import { Brand } from '@/constants/theme';
import { formatDueDate, formatTaskStatus } from '@/db/queries';
import { Card, DataState, Header, ProgressBar, Screen, SectionTitle, StatCard, StatusPill, useAppColors } from '@/components/thesismate/ui';
import { useProjectData } from '@/hooks/use-project-data';

const formatPesos = (cents: number) => `₱${(cents / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

export default function DashboardScreen() {
  const colors = useAppColors();
  const { project, members, tasks, progress, financial, loading, error, refresh } = useProjectData();
  const upcomingTasks = tasks.filter((task) => task.status !== 'done').slice(0, 3);
  const dueSoonCount = upcomingTasks.length;

  return (
    <Screen>
      <Header title="Good morning, Avery" subtitle="Here’s what’s happening with your thesis today." action={<View style={localStyles.bell}><Ionicons name="notifications-outline" size={20} color={colors.text} /></View>} />
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        <Card style={localStyles.overview}>
          <View style={localStyles.overviewTop}>
            <View><Text style={[localStyles.kicker, { color: Brand.primary }]}>CURRENT PROJECT</Text><Text style={[localStyles.projectTitle, { color: colors.text }]}>{project?.name ?? 'Thesis project'}</Text><Text style={[localStyles.projectMeta, { color: colors.textSecondary }]}>Capstone thesis · Due {project?.due_date ? formatDueDate(project.due_date) : 'not set'}</Text></View>
            <View style={localStyles.percent}><Text style={[localStyles.percentText, { color: Brand.primary }]}>{Math.round(progress.progress * 100)}%</Text><Text style={[localStyles.percentLabel, { color: colors.textSecondary }]}>complete</Text></View>
          </View>
          <ProgressBar progress={progress.progress} />
          <View style={localStyles.overviewBottom}><Text style={[localStyles.muted, { color: colors.textSecondary }]}>Overall progress</Text><Text style={[localStyles.muted, { color: colors.textSecondary }]}>{progress.completed_tasks} of {progress.total_tasks} tasks</Text></View>
        </Card>
        <View style={localStyles.stats}><StatCard icon="checkmark-circle-outline" value={`${progress.completed_tasks}`} label="Tasks done" accent={Brand.mint} /><StatCard icon="people-outline" value={`${members.length}`} label="Members" accent={Brand.secondary} /><StatCard icon="wallet-outline" value={formatPesos(financial.balance_cents)} label="Balance" accent={Brand.amber} /></View>
        <SectionTitle title="Upcoming tasks" action="View all" />
        {upcomingTasks.map((task) => <Card key={task.id} style={localStyles.taskCard}><View style={[localStyles.taskDot, { backgroundColor: task.stage_color ?? Brand.primary }]} /><View style={localStyles.taskCopy}><Text style={[localStyles.taskTitle, { color: colors.text }]}>{task.title}</Text><Text style={[localStyles.taskMeta, { color: colors.textSecondary }]}>{task.stage_title ?? 'Unstaged'} · {formatDueDate(task.due_date)}</Text></View><StatusPill label={formatTaskStatus(task.status)} tone={task.status === 'in_progress' ? 'primary' : 'neutral'} /></Card>)}
        <SectionTitle title="Project health" /><Card><View style={localStyles.healthRow}><Ionicons name="sparkles-outline" size={20} color={Brand.mint} /><Text style={[localStyles.healthText, { color: colors.text }]}>{dueSoonCount > 0 ? 'You’re on track for this week' : 'Your task list is clear'}</Text></View><Text style={[localStyles.healthSub, { color: colors.textSecondary }]}>{dueSoonCount} open task{dueSoonCount === 1 ? '' : 's'} currently shown from your project plan.</Text></Card>
      </DataState>
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  bell: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#17213A', shadowOpacity: 0.08, shadowRadius: 8, elevation: 2 },
  overview: { backgroundColor: Brand.softPrimary, borderColor: '#DDE1FF' },
  overviewTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  kicker: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  projectTitle: { fontSize: 19, fontWeight: '800', marginTop: 7 },
  projectMeta: { fontSize: 12, marginTop: 5 },
  percent: { alignItems: 'flex-end' },
  percentText: { fontSize: 29, fontWeight: '900' },
  percentLabel: { fontSize: 11 },
  overviewBottom: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 9 },
  muted: { fontSize: 11 },
  stats: { flexDirection: 'row', gap: 9, marginTop: 12 },
  taskCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 9, paddingVertical: 14 },
  taskDot: { width: 8, height: 8, borderRadius: 8, marginRight: 12 },
  taskCopy: { flex: 1 },
  taskTitle: { fontSize: 14, fontWeight: '700' },
  taskMeta: { fontSize: 12, marginTop: 4 },
  healthRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  healthText: { fontSize: 14, fontWeight: '700' },
  healthSub: { fontSize: 13, lineHeight: 19, marginTop: 8, marginLeft: 29 },
});
