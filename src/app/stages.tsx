import { Ionicons } from '@expo/vector-icons';
import { Text, View, StyleSheet } from 'react-native';

import { Brand } from '@/constants/theme';
import { Card, DataState, Header, ProgressBar, Screen, SectionTitle, useAppColors } from '@/components/thesismate/ui';
import { useProjectData } from '@/hooks/use-project-data';

export default function StagesScreen() {
  const colors = useAppColors();
  const { stages, progress, loading, error, refresh } = useProjectData();
  const activeStages = stages.filter((stage) => stage.status === 'in_progress').length;

  return (
    <Screen>
      <Header title="Project stages" subtitle="Move your thesis forward, one milestone at a time." />
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        <Card style={localStyles.summary}>
          <View>
            <Text style={[localStyles.summaryLabel, { color: colors.textSecondary }]}>STAGE PROGRESS</Text>
            <Text style={[localStyles.summaryValue, { color: colors.text }]}>{activeStages} of {stages.length} stages active</Text>
          </View>
          <View style={localStyles.circle}><Text style={localStyles.circleText}>{Math.round(progress.progress * 100)}%</Text></View>
        </Card>
        <SectionTitle title="Your roadmap" action={`${stages.length} stages`} />
        {stages.map((stage, index) => (
          <Card key={stage.id} style={localStyles.stageCard}>
            <View style={[localStyles.stageIcon, { backgroundColor: `${stage.color}18` }]}>
              <Ionicons name={stage.icon as keyof typeof Ionicons.glyphMap} size={21} color={stage.color} />
            </View>
            <View style={localStyles.stageCopy}>
              <View style={localStyles.stageTitleRow}>
                <Text style={[localStyles.stageTitle, { color: colors.text }]}>{stage.title}</Text>
                {stage.status === 'in_progress' && <Text style={localStyles.current}>CURRENT</Text>}
              </View>
              <Text style={[localStyles.stageSubtitle, { color: colors.textSecondary }]}>{stage.subtitle}</Text>
              <View style={localStyles.stageProgress}>
                <View style={localStyles.progressFlex}><ProgressBar progress={stage.progress} color={stage.color} /></View>
                <Text style={[localStyles.stagePercent, { color: colors.textSecondary }]}>{Math.round(stage.progress * 100)}%</Text>
              </View>
              {stage.total_tasks === 0 && <Text style={[localStyles.notStarted, { color: colors.textSecondary }]}>Not Started · No tasks yet</Text>}
            </View>
          </Card>
        ))}
      </DataState>
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Brand.softPrimary, borderColor: '#DDE1FF' },
  summaryLabel: { fontSize: 10, letterSpacing: 1, fontWeight: '800' },
  summaryValue: { fontSize: 19, fontWeight: '800', marginTop: 7 },
  circle: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  circleText: { color: Brand.primary, fontSize: 17, fontWeight: '900' },
  stageCard: { flexDirection: 'row', marginBottom: 10 },
  stageIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  stageCopy: { flex: 1 },
  stageTitleRow: { flexDirection: 'row', alignItems: 'center' },
  stageTitle: { fontSize: 15, fontWeight: '800', flex: 1 },
  current: { color: Brand.primary, fontSize: 9, fontWeight: '900', letterSpacing: 0.6 },
  stageSubtitle: { fontSize: 12, marginTop: 3 },
  stageProgress: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  progressFlex: { flex: 1 },
  stagePercent: { fontSize: 11, width: 30, textAlign: 'right' },
  notStarted: { fontSize: 10, marginTop: 6 },
});
