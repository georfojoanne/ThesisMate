import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View, StyleSheet } from 'react-native';

import { Brand } from '@/constants/theme';
import { Card, DataState, Header, Screen, SectionTitle, useAppColors } from '@/components/thesismate/ui';
import { useProjectData } from '@/hooks/use-project-data';

const formatPesos = (cents: number) => `₱${(cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function MaterialsScreen() {
  const colors = useAppColors();
  const { materials, loading, error, refresh, setMaterialPurchased, createQuickMaterial } = useProjectData();
  const total = materials.reduce((sum, item) => sum + item.estimated_cost_cents, 0);
  const purchasedCount = materials.filter((item) => item.purchased === 1).length;

  return (
    <Screen>
      <Header title="Materials" subtitle="Keep every project essential accounted for." action={<Pressable onPress={() => void createQuickMaterial()} style={localStyles.add}><Ionicons name="add" size={23} color="#FFFFFF" /></Pressable>} />
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        <Card style={localStyles.budget}>
          <View><Text style={[localStyles.budgetLabel, { color: colors.textSecondary }]}>ESTIMATED MATERIALS COST</Text><Text style={[localStyles.budgetValue, { color: colors.text }]}>{formatPesos(total)}</Text></View>
          <View style={localStyles.budgetIcon}><Ionicons name="cube-outline" size={24} color={Brand.amber} /></View>
        </Card>
        <SectionTitle title="Shopping checklist" action={`${purchasedCount}/${materials.length} purchased`} />
        {materials.map((item) => {
          const purchased = item.purchased === 1;
          return <Card key={item.id} style={localStyles.item}>
            <Pressable onPress={() => void setMaterialPurchased(item.id, !purchased)} style={[localStyles.check, purchased && localStyles.checked]}>{purchased && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}</Pressable>
            <View style={localStyles.copy}><Text style={[localStyles.name, { color: colors.text }]}>{item.name}</Text><Text style={[localStyles.quantity, { color: colors.textSecondary }]}>{item.quantity}</Text></View>
            <View style={localStyles.cost}><Text style={[localStyles.amount, { color: colors.text }]}>{formatPesos(item.estimated_cost_cents)}</Text><Text style={[localStyles.status, { color: purchased ? '#258C76' : colors.textSecondary }]}>{purchased ? 'Purchased' : 'To buy'}</Text></View>
          </Card>;
        })}
      </DataState>
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  add: { width: 40, height: 40, borderRadius: 14, backgroundColor: Brand.primary, alignItems: 'center', justifyContent: 'center' },
  budget: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Brand.softAmber, borderColor: '#FDE4B7' },
  budgetLabel: { fontSize: 10, letterSpacing: 1, fontWeight: '800' },
  budgetValue: { fontSize: 28, fontWeight: '900', marginTop: 6 },
  budgetIcon: { width: 53, height: 53, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', marginBottom: 9 },
  check: { width: 25, height: 25, borderRadius: 8, borderWidth: 1.5, borderColor: '#C7CCDA', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  checked: { backgroundColor: Brand.mint, borderColor: Brand.mint },
  copy: { flex: 1 },
  name: { fontSize: 14, fontWeight: '800' },
  quantity: { fontSize: 12, marginTop: 4 },
  cost: { alignItems: 'flex-end' },
  amount: { fontSize: 14, fontWeight: '800' },
  status: { fontSize: 11, fontWeight: '700', marginTop: 4 },
});
