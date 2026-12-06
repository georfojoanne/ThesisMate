import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/theme';
import { formatDateLabel } from '@/db/queries';
import { Card, DataState, Header, Screen, SectionTitle, StatCard, useAppColors } from '@/components/thesismate/ui';
import { useProjectData } from '@/hooks/use-project-data';

const formatPesos = (cents: number) => `₱${(cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function FinancesScreen() {
  const colors = useAppColors();
  const { financial, loading, error, refresh } = useProjectData();
  const activity = [
    ...financial.contributions.map((item) => ({ id: `contribution-${item.id}`, name: item.member_name ?? 'Member contribution', type: 'Contribution', amount: `+${formatPesos(item.amount_cents)}`, date: item.contributed_at, color: Brand.mint, icon: 'person-outline' as const })),
    ...financial.expenses.map((item) => ({ id: `expense-${item.id}`, name: item.description, type: item.material_name ? 'Materials' : 'Project expense', amount: `−${formatPesos(item.amount_cents)}`, date: item.spent_at, color: Brand.coral, icon: 'cart-outline' as const })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  return (
    <Screen>
      <Header title="Finances" subtitle="A clear view of your group’s project budget." action={<View style={localStyles.more}><Ionicons name="ellipsis-horizontal" size={20} color={colors.text} /></View>} />
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        <Card style={localStyles.balance}><View><Text style={[localStyles.label, { color: colors.textSecondary }]}>REMAINING BALANCE</Text><Text style={[localStyles.value, { color: colors.text }]}>{formatPesos(financial.balance_cents)}</Text><Text style={[localStyles.caption, { color: colors.textSecondary }]}>of {formatPesos(financial.contribution_total_cents)} total contributions</Text></View><Ionicons name="wallet-outline" size={34} color={Brand.primary} /></Card>
        <View style={localStyles.stats}><StatCard icon="arrow-down-circle-outline" value={formatPesos(financial.contribution_total_cents)} label="Contributions" accent={Brand.mint} /><StatCard icon="arrow-up-circle-outline" value={formatPesos(financial.expense_total_cents)} label="Expenses" accent={Brand.coral} /></View>
        <SectionTitle title="Recent activity" action="View ledger" />
        <Card>{activity.map((item) => <View key={item.id} style={localStyles.row}><View style={[localStyles.activityIcon, { backgroundColor: `${item.color}18` }]}><Ionicons name={item.icon} size={17} color={item.color} /></View><View style={localStyles.rowCopy}><Text style={[localStyles.rowName, { color: colors.text }]}>{item.name}</Text><Text style={[localStyles.rowType, { color: colors.textSecondary }]}>{item.type} · {formatDateLabel(item.date)}</Text></View><Text style={[localStyles.amount, { color: item.color }]}>{item.amount}</Text></View>)}</Card>
      </DataState>
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  more: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  balance: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Brand.softPrimary, borderColor: '#DDE1FF' },
  label: { fontSize: 10, letterSpacing: 1, fontWeight: '800' },
  value: { fontSize: 29, fontWeight: '900', marginTop: 6 },
  caption: { fontSize: 12, marginTop: 4 },
  stats: { flexDirection: 'row', gap: 9, marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#EFF0F5' },
  activityIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  rowCopy: { flex: 1 },
  rowName: { fontSize: 13, fontWeight: '800' },
  rowType: { fontSize: 11, marginTop: 3 },
  amount: { fontSize: 13, fontWeight: '800' },
});
