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
import {
  filterTasks,
  formatDueDate,
  formatPriority,
  formatTaskStatus,
  type TaskFilter,
  type TaskMutationInput,
} from '@/db/queries';
import type { TaskPriority, TaskStatus } from '@/db/types';
import { useProjectData } from '@/hooks/use-project-data';
import {
  Avatar,
  Card,
  DataState,
  EmptyState,
  Header,
  Screen,
  SectionTitle,
  StatusPill,
  useAppColors,
} from '@/components/thesismate/ui';

const nextStatus: Record<TaskStatus, TaskStatus> = {
  todo: 'in_progress',
  in_progress: 'done',
  done: 'todo',
};

const priorityOptions: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const statusOptions: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

type TaskFormState = {
  title: string;
  priority: TaskPriority;
  dueDate: string;
  stageId: number | null;
  assignedMemberId: number | null;
  status: TaskStatus;
};

const emptyForm: TaskFormState = {
  title: '',
  priority: 'medium',
  dueDate: '',
  stageId: null,
  assignedMemberId: null,
  status: 'todo',
};

export default function TasksScreen() {
  const colors = useAppColors();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [form, setForm] = useState<TaskFormState>(emptyForm);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const {
    tasks,
    stages,
    members,
    loading,
    error,
    refresh,
    setTaskStatus,
    createProjectTask,
    updateProjectTask,
    deleteProjectTask,
  } = useProjectData();

  const visibleTasks = filterTasks(tasks, filter);
  const inProgressCount = tasks.filter((task) => task.status === 'in_progress').length;
  const doneCount = tasks.filter((task) => task.status === 'done').length;

  const openCreateForm = () => {
    setEditingTaskId(null);
    setForm({ ...emptyForm, stageId: stages[0]?.id ?? null });
    setFormError(null);
    setFeedback(null);
    setFormVisible(true);
  };

  const openEditForm = (taskId: number) => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    setEditingTaskId(task.id);
    setForm({
      title: task.title,
      priority: task.priority,
      dueDate: task.due_date ?? '',
      stageId: task.stage_id ?? stages[0]?.id ?? null,
      assignedMemberId: task.assigned_member_id,
      status: task.status,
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
    const title = form.title.trim();
    if (!title) {
      setFormError('Task title is required.');
      return;
    }
    if (!form.stageId) {
      setFormError('Choose a stage for this task.');
      return;
    }
    if (form.dueDate && !isValidDate(form.dueDate.trim())) {
      setFormError('Enter a valid due date using YYYY-MM-DD.');
      return;
    }

    const input: TaskMutationInput = {
      title,
      priority: form.priority,
      dueDate: form.dueDate.trim() || null,
      stageId: form.stageId,
      assignedMemberId: form.assignedMemberId,
      status: form.status,
    };

    setSaving(true);
    setFormError(null);
    try {
      if (editingTaskId === null) {
        await createProjectTask(input);
        setFeedback('Task created.');
      } else {
        await updateProjectTask(editingTaskId, input);
        setFeedback('Task updated.');
      }
      setFormVisible(false);
    } catch (cause: unknown) {
      setFormError(cause instanceof Error ? cause.message : 'The task could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (editingTaskId === null || saving) return;
    Alert.alert('Delete task?', 'This task will be permanently removed from the project.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => void confirmDelete(editingTaskId),
      },
    ]);
  };

  const confirmDelete = async (taskId: number) => {
    setSaving(true);
    setFormError(null);
    try {
      await deleteProjectTask(taskId);
      setFormVisible(false);
      setFeedback('Task deleted.');
    } catch (cause: unknown) {
      setFormError(cause instanceof Error ? cause.message : 'The task could not be deleted.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (taskId: number, status: TaskStatus) => {
    if (busyTaskId !== null || saving) return;
    setBusyTaskId(taskId);
    try {
      await setTaskStatus(taskId, nextStatus[status]);
      setFeedback('Task status updated.');
    } catch (cause: unknown) {
      setFeedback(cause instanceof Error ? cause.message : 'The task status could not be updated.');
    } finally {
      setBusyTaskId(null);
    }
  };

  return (
    <Screen>
      <Header
        title="Tasks"
        subtitle="Stay on top of the little steps that make progress."
        action={
          <Pressable
            accessibilityLabel="Create task"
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
        {feedback && <Text style={[localStyles.feedback, { color: Brand.mint }]}>{feedback}</Text>}
        <View style={localStyles.filters}>
          <FilterButton label={`All tasks · ${tasks.length}`} active={filter === 'all'} onPress={() => setFilter('all')} />
          <FilterButton label={`In progress · ${inProgressCount}`} active={filter === 'in_progress'} onPress={() => setFilter('in_progress')} />
          <FilterButton label={`Done · ${doneCount}`} active={filter === 'done'} onPress={() => setFilter('done')} />
        </View>
        <SectionTitle title="All tasks" action={`${tasks.length} total`} />
        {tasks.length === 0 ? (
          <EmptyState icon="checkbox-outline" title="No tasks yet" message="Create your first task to start tracking the project." />
        ) : (
          visibleTasks.map((task) => {
            const isDone = task.status === 'done';
            const tone = isDone ? 'success' : task.status === 'in_progress' ? 'primary' : 'neutral';
            return (
              <Card key={task.id} style={localStyles.card}>
                <View style={localStyles.cardTop}>
                  <Pressable
                    accessibilityLabel={`Change status for ${task.title}`}
                    accessibilityRole="button"
                    disabled={busyTaskId !== null || saving}
                    onPress={() => void handleToggleStatus(task.id, task.status)}
                    style={[localStyles.check, isDone && localStyles.checked, busyTaskId === task.id && localStyles.disabled]}
                  >
                    {isDone && <Ionicons name="checkmark" size={15} color="#FFFFFF" />}
                  </Pressable>
                  <Pressable accessibilityLabel={`Edit ${task.title}`} accessibilityRole="button" onPress={() => openEditForm(task.id)} style={localStyles.copy}>
                    <Text style={[localStyles.title, { color: colors.text }]}>{task.title}</Text>
                    <Text style={[localStyles.meta, { color: colors.textSecondary }]}>{task.stage_title ?? 'Unstaged'} · {formatDueDate(task.due_date)}</Text>
                  </Pressable>
                  {task.member_initials && <Avatar initials={task.member_initials} color={task.member_color ?? Brand.primary} size={31} />}
                  <Pressable accessibilityLabel={`Edit ${task.title}`} accessibilityRole="button" onPress={() => openEditForm(task.id)} style={localStyles.editButton}>
                    <Ionicons name="create-outline" size={17} color={colors.textSecondary} />
                  </Pressable>
                </View>
                <View style={localStyles.bottom}>
                  <StatusPill label={formatTaskStatus(task.status)} tone={tone} />
                  <Text style={[localStyles.priority, { color: task.priority === 'high' ? Brand.coral : colors.textSecondary }]}>{formatPriority(task.priority)} priority</Text>
                </View>
              </Card>
            );
          })
        )}
        {tasks.length > 0 && visibleTasks.length === 0 && <Text style={[localStyles.noResults, { color: colors.textSecondary }]}>No tasks match this filter.</Text>}
      </DataState>
      <TaskFormModal
        visible={formVisible}
        editing={editingTaskId !== null}
        form={form}
        stages={stages}
        members={members}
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

function TaskFormModal({
  visible,
  editing,
  form,
  stages,
  members,
  saving,
  error,
  onChange,
  onClose,
  onSave,
  onDelete,
}: {
  visible: boolean;
  editing: boolean;
  form: TaskFormState;
  stages: { id: number; title: string }[];
  members: { id: number; name: string; initials: string; color: string }[];
  saving: boolean;
  error: string | null;
  onChange: (form: TaskFormState) => void;
  onClose: () => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  const colors = useAppColors();
  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={localStyles.modalOverlay}>
        <View style={[localStyles.modalCard, { backgroundColor: colors.backgroundElement }]}>
          <View style={localStyles.modalHeader}>
            <View><Text style={[localStyles.modalEyebrow, { color: Brand.primary }]}>{editing ? 'EDIT TASK' : 'NEW TASK'}</Text><Text style={[localStyles.modalTitle, { color: colors.text }]}>{editing ? 'Update task' : 'Create a task'}</Text></View>
            <Pressable accessibilityLabel="Close task form" accessibilityRole="button" disabled={saving} onPress={onClose} style={localStyles.closeButton}><Ionicons name="close" size={21} color={colors.textSecondary} /></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={localStyles.formContent}>
            <Text style={[localStyles.label, { color: colors.text }]}>Task title *</Text>
            <TextInput accessibilityLabel="Task title" autoCapitalize="sentences" editable={!saving} maxLength={160} onChangeText={(title) => onChange({ ...form, title })} placeholder="e.g. Finalize research questions" placeholderTextColor="#9AA3BA" style={[localStyles.input, { color: colors.text, borderColor: Brand.border }]} value={form.title} />
            <Text style={[localStyles.label, { color: colors.text }]}>Priority</Text>
            <View style={localStyles.optionRow}>{priorityOptions.map((option) => <ChoiceButton key={option.value} label={option.label} selected={form.priority === option.value} disabled={saving} onPress={() => onChange({ ...form, priority: option.value })} />)}</View>
            <Text style={[localStyles.label, { color: colors.text }]}>Due date <Text style={{ color: colors.textSecondary }}>(optional)</Text></Text>
            <TextInput accessibilityLabel="Due date" autoCapitalize="none" editable={!saving} keyboardType="numbers-and-punctuation" onChangeText={(dueDate) => onChange({ ...form, dueDate })} placeholder="YYYY-MM-DD" placeholderTextColor="#9AA3BA" style={[localStyles.input, { color: colors.text, borderColor: Brand.border }]} value={form.dueDate} />
            <Text style={[localStyles.label, { color: colors.text }]}>Stage *</Text>
            <View style={localStyles.optionWrap}>{stages.map((stage) => <ChoiceButton key={stage.id} label={stage.title} selected={form.stageId === stage.id} disabled={saving} onPress={() => onChange({ ...form, stageId: stage.id })} />)}</View>
            <Text style={[localStyles.label, { color: colors.text }]}>Assigned member <Text style={{ color: colors.textSecondary }}>(optional)</Text></Text>
            <View style={localStyles.optionWrap}><ChoiceButton label="Unassigned" selected={form.assignedMemberId === null} disabled={saving} onPress={() => onChange({ ...form, assignedMemberId: null })} />{members.map((member) => <ChoiceButton key={member.id} label={member.name} selected={form.assignedMemberId === member.id} disabled={saving} onPress={() => onChange({ ...form, assignedMemberId: member.id })} />)}</View>
            {editing && <><Text style={[localStyles.label, { color: colors.text }]}>Status</Text><View style={localStyles.optionWrap}>{statusOptions.map((option) => <ChoiceButton key={option.value} label={option.label} selected={form.status === option.value} disabled={saving} onPress={() => onChange({ ...form, status: option.value })} />)}</View></>}
            {error && <Text accessibilityRole="alert" style={localStyles.formError}>{error}</Text>}
            <View style={localStyles.formActions}><Pressable accessibilityRole="button" disabled={saving} onPress={onClose} style={[localStyles.cancelButton, saving && localStyles.disabled]}><Text style={[localStyles.cancelText, { color: colors.textSecondary }]}>Cancel</Text></Pressable><Pressable accessibilityRole="button" disabled={saving} onPress={onSave} style={[localStyles.saveButton, saving && localStyles.disabled]}>{saving ? <Text style={localStyles.saveText}>Saving…</Text> : <Text style={localStyles.saveText}>{editing ? 'Save changes' : 'Create task'}</Text>}</Pressable></View>
            {editing && <Pressable accessibilityRole="button" disabled={saving} onPress={onDelete} style={[localStyles.deleteButton, saving && localStyles.disabled]}><Ionicons name="trash-outline" size={16} color={Brand.coral} /><Text style={localStyles.deleteText}>Delete task</Text></Pressable>}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ChoiceButton({ label, selected, disabled, onPress }: { label: string; selected: boolean; disabled: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} style={[localStyles.choice, selected && localStyles.choiceSelected, disabled && localStyles.disabled]}><Text style={[localStyles.choiceText, selected && localStyles.choiceTextSelected]}>{label}</Text></Pressable>;
}

function FilterButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress}><StatusPill label={label} tone={active ? 'primary' : 'neutral'} /></Pressable>;
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

const localStyles = StyleSheet.create({
  add: { width: 40, height: 40, borderRadius: 14, backgroundColor: Brand.primary, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.55 },
  feedback: { fontSize: 12, fontWeight: '700', marginBottom: 10 },
  filters: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  card: { marginBottom: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  check: { width: 28, height: 28, borderRadius: 9, borderWidth: 1.5, borderColor: '#C7CCDA', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  checked: { backgroundColor: Brand.mint, borderColor: Brand.mint },
  copy: { flex: 1 },
  title: { fontSize: 14, fontWeight: '800' },
  meta: { fontSize: 12, marginTop: 4 },
  editButton: { padding: 8, marginLeft: 3 },
  bottom: { flexDirection: 'row', alignItems: 'center', marginTop: 13, paddingLeft: 38 },
  priority: { fontSize: 11, fontWeight: '700', marginLeft: 10 },
  noResults: { fontSize: 13, textAlign: 'center', paddingVertical: 24 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(23, 33, 58, 0.42)' },
  modalCard: { borderTopLeftRadius: 26, borderTopRightRadius: 26, maxHeight: '92%', paddingHorizontal: 20, paddingTop: 18 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  modalEyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  modalTitle: { fontSize: 23, fontWeight: '900', marginTop: 5 },
  closeButton: { padding: 5 },
  formContent: { paddingBottom: 26 },
  label: { fontSize: 13, fontWeight: '800', marginTop: 16, marginBottom: 7 },
  input: { borderWidth: 1, borderRadius: 13, fontSize: 14, minHeight: 46, paddingHorizontal: 13, paddingVertical: 10 },
  optionRow: { flexDirection: 'row', gap: 8 },
  optionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { borderWidth: 1, borderColor: Brand.border, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: '#FFFFFF' },
  choiceSelected: { backgroundColor: Brand.softPrimary, borderColor: Brand.primary },
  choiceText: { color: '#6F7892', fontSize: 12, fontWeight: '700' },
  choiceTextSelected: { color: Brand.primary },
  formError: { color: Brand.coral, fontSize: 12, fontWeight: '700', lineHeight: 18, marginTop: 15 },
  formActions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  cancelButton: { alignItems: 'center', borderRadius: 13, borderWidth: 1, borderColor: Brand.border, flex: 1, justifyContent: 'center', minHeight: 48 },
  cancelText: { fontSize: 13, fontWeight: '800' },
  saveButton: { alignItems: 'center', backgroundColor: Brand.primary, borderRadius: 13, flex: 1.5, justifyContent: 'center', minHeight: 48 },
  saveText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  deleteButton: { alignItems: 'center', flexDirection: 'row', gap: 7, justifyContent: 'center', marginTop: 17, minHeight: 44 },
  deleteText: { color: Brand.coral, fontSize: 13, fontWeight: '800' },
});
