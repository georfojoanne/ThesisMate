import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Brand } from '@/constants/theme';
import { MATERIAL_UNITS, type MaterialMutationInput } from '@/db/queries';
import { useProjectData } from '@/hooks/use-project-data';
import {
  Card,
  DataState,
  EmptyState,
  Header,
  Screen,
  SectionTitle,
  useAppColors,
} from '@/components/thesismate/ui';

type MaterialFormState = {
  name: string;
  quantity: string;
  unit: string;
  customUnit: string;
  unitCost: string;
};

const emptyForm: MaterialFormState = { name: '', quantity: '1', unit: 'Piece', customUnit: '', unitCost: '0' };

const formatPesos = (cents: number) =>
  `₱${(cents / 100).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function MaterialsScreen() {
  const colors = useAppColors();
  const [form, setForm] = useState<MaterialFormState>(emptyForm);
  const [editingMaterialId, setEditingMaterialId] = useState<number | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyMaterialId, setBusyMaterialId] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const {
    materials,
    loading,
    error,
    refresh,
    setMaterialPurchased,
    createProjectMaterial,
    updateProjectMaterial,
    deleteProjectMaterial,
  } = useProjectData();

  const total = materials.reduce((sum, item) => sum + item.estimated_cost_cents, 0);
  const purchasedCount = materials.filter((item) => item.purchased === 1).length;

  const openCreateForm = () => {
    setEditingMaterialId(null);
    setForm(emptyForm);
    setFormError(null);
    setFeedback(null);
    setFormVisible(true);
  };

  const openEditForm = (materialId: number) => {
    const material = materials.find((item) => item.id === materialId);
    if (!material) return;
    setEditingMaterialId(material.id);
    setForm({
      name: material.name,
      quantity: String(material.quantity_value),
      unit: isStandardUnit(material.unit) ? material.unit : 'Other',
      customUnit: isStandardUnit(material.unit) ? '' : material.unit,
      unitCost: (material.unit_cost_cents / 100).toFixed(2),
    });
    setFormError(null);
    setFeedback(null);
    setFormVisible(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormVisible(false);
    setFormError(null);
  };

  const handleSave = async () => {
    if (saving) return;
    const name = form.name.trim();
    const quantityValue = Number(form.quantity.trim());
    const unitCostCents = parsePesosToCents(form.unitCost);
    const unit = form.unit === 'Other' ? form.customUnit.trim() : form.unit.trim();

    if (!name) {
      setFormError('Material name is required.');
      return;
    }
    if (!Number.isFinite(quantityValue) || quantityValue <= 0) {
      setFormError('Quantity must be greater than zero.');
      return;
    }
    if (!unit) {
      setFormError(form.unit === 'Other' ? 'Enter a custom unit.' : 'Choose a unit of measurement.');
      return;
    }
    if (unitCostCents === null) {
      setFormError('Enter a valid unit cost of zero or greater.');
      return;
    }

    const input: MaterialMutationInput = { name, quantityValue, unit, unitCostCents: unitCostCents ?? 0 };
    setSaving(true);
    setFormError(null);
    try {
      if (editingMaterialId === null) {
        await createProjectMaterial(input);
        setFeedback('Material added.');
      } else {
        await updateProjectMaterial(editingMaterialId, input);
        setFeedback('Material updated.');
      }
      setFormVisible(false);
    } catch (cause: unknown) {
      setFormError(cause instanceof Error ? cause.message : 'The material could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (editingMaterialId === null || saving) return;
    Alert.alert(
      'Delete material?',
      'The material will be removed. Any linked expenses will be preserved without the material link.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void confirmDelete(editingMaterialId) },
      ],
    );
  };

  const confirmDelete = async (materialId: number) => {
    setSaving(true);
    setFormError(null);
    try {
      await deleteProjectMaterial(materialId);
      setFormVisible(false);
      setFeedback('Material deleted.');
    } catch (cause: unknown) {
      setFormError(cause instanceof Error ? cause.message : 'The material could not be deleted.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePurchased = async (materialId: number, purchased: boolean) => {
    if (busyMaterialId !== null || saving) return;
    setBusyMaterialId(materialId);
    try {
      await setMaterialPurchased(materialId, !purchased);
      setFeedback('Purchase status updated.');
    } catch (cause: unknown) {
      setFeedback(cause instanceof Error ? cause.message : 'Purchase status could not be updated.');
    } finally {
      setBusyMaterialId(null);
    }
  };

  return (
    <Screen>
      <Header
        title="Materials"
        subtitle="Keep every project essential accounted for."
        action={
          <Pressable
            accessibilityLabel="Add material"
            accessibilityRole="button"
            disabled={saving}
            onPress={openCreateForm}
            style={({ pressed }) => [localStyles.add, pressed && localStyles.pressed, saving && localStyles.disabled]}
          >
            <Ionicons name="add" size={23} color="#FFFFFF" />
          </Pressable>
        }
      />
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        {feedback && <Text style={localStyles.feedback}>{feedback}</Text>}
        <Card style={localStyles.budget}>
          <View>
            <Text style={[localStyles.budgetLabel, { color: colors.textSecondary }]}>ESTIMATED MATERIALS COST</Text>
            <Text style={[localStyles.budgetValue, { color: colors.text }]}>{formatPesos(total)}</Text>
          </View>
          <View style={localStyles.budgetIcon}><Ionicons name="cube-outline" size={24} color={Brand.amber} /></View>
        </Card>
        <SectionTitle title="Shopping checklist" action={`${purchasedCount}/${materials.length} purchased`} />
        {materials.length === 0 ? (
          <EmptyState icon="cube-outline" title="No materials yet" message="Add the materials your project needs to get started." />
        ) : (
          materials.map((item) => {
            const purchased = item.purchased === 1;
            return (
              <Card key={item.id} style={localStyles.item}>
                <Pressable
                  accessibilityLabel={`${purchased ? 'Mark' : 'Mark'} ${item.name} as ${purchased ? 'not purchased' : 'purchased'}`}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: purchased, disabled: busyMaterialId !== null || saving }}
                  disabled={busyMaterialId !== null || saving}
                  onPress={() => void handleTogglePurchased(item.id, purchased)}
                  style={[localStyles.check, purchased && localStyles.checked, busyMaterialId === item.id && localStyles.disabled]}
                >
                  {purchased && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
                </Pressable>
                <Pressable accessibilityLabel={`Edit ${item.name}`} accessibilityRole="button" onPress={() => openEditForm(item.id)} style={localStyles.copy}>
                  <Text style={[localStyles.name, { color: colors.text }]}>{item.name}</Text>
                  <Text style={[localStyles.quantity, { color: colors.textSecondary }]}>{formatQuantity(item.quantity_value)} {formatUnit(item.unit, item.quantity_value)}</Text>
                </Pressable>
                <View style={localStyles.cost}><Text style={[localStyles.unitCost, { color: colors.textSecondary }]}>{formatPesos(item.unit_cost_cents)} / {formatUnit(item.unit, 1)}</Text><Text style={[localStyles.amount, { color: colors.text }]}>{formatPesos(item.estimated_cost_cents)}</Text><Text style={[localStyles.status, { color: purchased ? '#258C76' : colors.textSecondary }]}>{purchased ? 'Purchased' : 'To buy'}</Text></View>
                <Pressable accessibilityLabel={`Edit ${item.name}`} accessibilityRole="button" onPress={() => openEditForm(item.id)} style={localStyles.editButton}><Ionicons name="create-outline" size={17} color={colors.textSecondary} /></Pressable>
              </Card>
            );
          })
        )}
      </DataState>
      <MaterialFormModal
        visible={formVisible}
        editing={editingMaterialId !== null}
        form={form}
        saving={saving}
        error={formError}
        onChange={setForm}
        onClose={closeForm}
        onSave={() => void handleSave()}
        onDelete={handleDelete}
      />
    </Screen>
  );
}

function MaterialFormModal({
  visible,
  editing,
  form,
  saving,
  error,
  onChange,
  onClose,
  onSave,
  onDelete,
}: {
  visible: boolean;
  editing: boolean;
  form: MaterialFormState;
  saving: boolean;
  error: string | null;
  onChange: (form: MaterialFormState) => void;
  onClose: () => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  const colors = useAppColors();
  const quantity = Number(form.quantity);
  const unitCost = parsePesosToCents(form.unitCost) ?? 0;
  const total = Number.isFinite(quantity) && quantity > 0 ? Math.round(quantity * unitCost) : 0;

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={localStyles.modalOverlay}>
        <View style={[localStyles.modalCard, { backgroundColor: colors.backgroundElement }]}>
          <View style={localStyles.modalHeader}><View><Text style={[localStyles.modalEyebrow, { color: Brand.primary }]}>{editing ? 'EDIT MATERIAL' : 'NEW MATERIAL'}</Text><Text style={[localStyles.modalTitle, { color: colors.text }]}>{editing ? 'Update material' : 'Add material'}</Text></View><Pressable accessibilityLabel="Close material form" accessibilityRole="button" disabled={saving} onPress={onClose} style={localStyles.closeButton}><Ionicons name="close" size={21} color={colors.textSecondary} /></Pressable></View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={localStyles.formContent}>
            <Text style={[localStyles.label, { color: colors.text }]}>Material name *</Text>
            <TextInput accessibilityLabel="Material name" autoCapitalize="sentences" editable={!saving} maxLength={120} onChangeText={(name) => onChange({ ...form, name })} placeholder="e.g. A4 bond paper" placeholderTextColor="#9AA3BA" style={[localStyles.input, { color: colors.text, borderColor: Brand.border }]} value={form.name} />
            <Text style={[localStyles.label, { color: colors.text }]}>Quantity *</Text>
            <TextInput accessibilityLabel="Material quantity" editable={!saving} keyboardType="decimal-pad" onChangeText={(quantity) => onChange({ ...form, quantity })} placeholder="e.g. 2" placeholderTextColor="#9AA3BA" style={[localStyles.input, { color: colors.text, borderColor: Brand.border }]} value={form.quantity} />
            <Text style={[localStyles.label, { color: colors.text }]}>Unit of measurement *</Text>
            <View style={localStyles.unitOptions}>{MATERIAL_UNITS.map((unit) => <Pressable key={unit} accessibilityRole="button" accessibilityState={{ selected: form.unit === unit, disabled: saving }} disabled={saving} onPress={() => onChange({ ...form, unit })} style={[localStyles.unitChoice, form.unit === unit && localStyles.unitChoiceSelected, saving && localStyles.disabled]}><Text style={[localStyles.unitChoiceText, form.unit === unit && localStyles.unitChoiceTextSelected]}>{unit}</Text></Pressable>)}</View>
            {form.unit === 'Other' && <TextInput accessibilityLabel="Custom unit" autoCapitalize="words" editable={!saving} maxLength={30} onChangeText={(customUnit) => onChange({ ...form, customUnit })} placeholder="Enter custom unit" placeholderTextColor="#9AA3BA" style={[localStyles.input, localStyles.customUnitInput, { color: colors.text, borderColor: Brand.border }]} value={form.customUnit} />}
            <Text style={[localStyles.label, { color: colors.text }]}>Estimated unit cost *</Text>
            <TextInput accessibilityLabel="Estimated unit cost" editable={!saving} keyboardType="decimal-pad" onChangeText={(unitCost) => onChange({ ...form, unitCost })} placeholder="e.g. 170.00" placeholderTextColor="#9AA3BA" style={[localStyles.input, { color: colors.text, borderColor: Brand.border }]} value={form.unitCost} />
            <Card style={localStyles.totalCard}><Text style={[localStyles.totalLabel, { color: colors.textSecondary }]}>ESTIMATED TOTAL COST</Text><Text style={[localStyles.totalValue, { color: colors.text }]}>{formatPesos(total)}</Text><Text style={[localStyles.totalFormula, { color: colors.textSecondary }]}>{Number.isFinite(quantity) ? quantity : 0} × {formatPesos(unitCost)}</Text></Card>
            {error && <Text accessibilityRole="alert" style={localStyles.formError}>{error}</Text>}
            <View style={localStyles.formActions}><Pressable accessibilityRole="button" disabled={saving} onPress={onClose} style={[localStyles.cancelButton, saving && localStyles.disabled]}><Text style={[localStyles.cancelText, { color: colors.textSecondary }]}>Cancel</Text></Pressable><Pressable accessibilityRole="button" disabled={saving} onPress={onSave} style={[localStyles.saveButton, saving && localStyles.disabled]}><Text style={localStyles.saveText}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add material'}</Text></Pressable></View>
            {editing && <Pressable accessibilityRole="button" disabled={saving} onPress={onDelete} style={[localStyles.deleteButton, saving && localStyles.disabled]}><Ionicons name="trash-outline" size={16} color={Brand.coral} /><Text style={localStyles.deleteText}>Delete material</Text></Pressable>}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function parsePesosToCents(value: string) {
  const normalized = value.trim().replace(/,/g, '');
  if (!normalized || !/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) : null;
}

function isStandardUnit(value: string) {
  return value !== 'Other' && (MATERIAL_UNITS as readonly string[]).includes(value);
}

function formatQuantity(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}

function formatUnit(unit: string, quantity: number) {
  if (quantity === 1) return unit;
  const plurals: Record<string, string> = {
    Piece: 'Pieces', Ream: 'Reams', Pack: 'Packs', Box: 'Boxes', Set: 'Sets', Roll: 'Rolls',
    Bottle: 'Bottles', Meter: 'Meters', Kilometer: 'Kilometers', Gram: 'Grams', Kilogram: 'Kilograms',
    Milliliter: 'Milliliters', Liter: 'Liters', Page: 'Pages',
  };
  return plurals[unit] ?? (unit.endsWith('s') ? unit : `${unit}s`);
}

const localStyles = StyleSheet.create({
  add: { width: 40, height: 40, borderRadius: 14, backgroundColor: Brand.primary, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.55 },
  feedback: { color: Brand.mint, fontSize: 12, fontWeight: '700', marginBottom: 10 },
  budget: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Brand.softAmber, borderColor: '#FDE4B7' },
  budgetLabel: { fontSize: 10, letterSpacing: 1, fontWeight: '800' },
  budgetValue: { fontSize: 28, fontWeight: '900', marginTop: 6 },
  budgetIcon: { width: 53, height: 53, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', marginBottom: 9 },
  check: { width: 28, height: 28, borderRadius: 9, borderWidth: 1.5, borderColor: '#C7CCDA', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  checked: { backgroundColor: Brand.mint, borderColor: Brand.mint },
  copy: { flex: 1 },
  name: { fontSize: 14, fontWeight: '800' },
  quantity: { fontSize: 12, marginTop: 4 },
  cost: { alignItems: 'flex-end' },
  unitCost: { fontSize: 10, marginBottom: 2 },
  amount: { fontSize: 14, fontWeight: '800' },
  status: { fontSize: 11, fontWeight: '700', marginTop: 4 },
  editButton: { padding: 8, marginLeft: 2 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(23, 33, 58, 0.42)' },
  modalCard: { borderTopLeftRadius: 26, borderTopRightRadius: 26, maxHeight: '92%', paddingHorizontal: 20, paddingTop: 18 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  modalEyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  modalTitle: { fontSize: 23, fontWeight: '900', marginTop: 5 },
  closeButton: { padding: 5 },
  formContent: { paddingBottom: 26 },
  label: { fontSize: 13, fontWeight: '800', marginTop: 16, marginBottom: 7 },
  input: { borderWidth: 1, borderRadius: 13, fontSize: 14, minHeight: 46, paddingHorizontal: 13, paddingVertical: 10 },
  customUnitInput: { marginTop: 10 },
  unitOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  unitChoice: { backgroundColor: '#FFFFFF', borderColor: Brand.border, borderRadius: 11, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 8 },
  unitChoiceSelected: { backgroundColor: Brand.softPrimary, borderColor: Brand.primary },
  unitChoiceText: { color: '#6F7892', fontSize: 11, fontWeight: '700' },
  unitChoiceTextSelected: { color: Brand.primary },
  totalCard: { backgroundColor: Brand.softAmber, borderColor: '#FDE4B7', marginTop: 18 },
  totalLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  totalValue: { fontSize: 25, fontWeight: '900', marginTop: 6 },
  totalFormula: { fontSize: 11, marginTop: 4 },
  formError: { color: Brand.coral, fontSize: 12, fontWeight: '700', lineHeight: 18, marginTop: 15 },
  formActions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  cancelButton: { alignItems: 'center', borderRadius: 13, borderWidth: 1, borderColor: Brand.border, flex: 1, justifyContent: 'center', minHeight: 48 },
  cancelText: { fontSize: 13, fontWeight: '800' },
  saveButton: { alignItems: 'center', backgroundColor: Brand.primary, borderRadius: 13, flex: 1.5, justifyContent: 'center', minHeight: 48 },
  saveText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  deleteButton: { alignItems: 'center', flexDirection: 'row', gap: 7, justifyContent: 'center', marginTop: 17, minHeight: 44 },
  deleteText: { color: Brand.coral, fontSize: 13, fontWeight: '800' },
});
