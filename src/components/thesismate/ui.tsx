import { Ionicons } from '@expo/vector-icons';
import { PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, ViewStyle, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand, Colors } from '@/constants/theme';

export const useAppColors = () => Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

export function Screen({ children, scroll = true }: PropsWithChildren<{ scroll?: boolean }>) {
  const colors = useAppColors();
  const content = <View style={[styles.content, { backgroundColor: colors.background }]}>{children}</View>;
  return <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.background }]}>{scroll ? <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>{content}</ScrollView> : content}</SafeAreaView>;
}

export function Header({ eyebrow = 'THESISMATE', title, subtitle, action }: { eyebrow?: string; title: string; subtitle?: string; action?: React.ReactNode }) {
  const colors = useAppColors();
  return <View style={styles.header}><View style={styles.headerCopy}><Text style={styles.eyebrow}>{eyebrow}</Text><Text style={[styles.title, { color: colors.text }]}>{title}</Text>{subtitle && <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>}</View>{action}</View>;
}

export function Card({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  const colors = useAppColors();
  return <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: Brand.border }, style]}>{children}</View>;
}

export function SectionTitle({ title, action }: { title: string; action?: string }) {
  const colors = useAppColors();
  return <View style={styles.sectionTitle}><Text style={[styles.sectionText, { color: colors.text }]}>{title}</Text>{action && <Text style={styles.action}>{action}</Text>}</View>;
}

export function ProgressBar({ progress, color = Brand.primary }: { progress: number; color?: string }) {
  const colors = useAppColors();
  return <View style={[styles.progressTrack, { backgroundColor: colors.backgroundSelected }]}><View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%`, backgroundColor: color }]} /></View>;
}

export function StatusPill({ label, tone = 'primary' }: { label: string; tone?: 'primary' | 'success' | 'warning' | 'neutral' }) {
  const tones = { primary: [Brand.softPrimary, Brand.primary], success: [Brand.softMint, '#258C76'], warning: [Brand.softAmber, '#B87818'], neutral: ['#F0F1F5', '#6F7892'] } as const;
  const [backgroundColor, color] = tones[tone];
  return <View style={[styles.pill, { backgroundColor }]}><Text style={[styles.pillText, { color }]}>{label}</Text></View>;
}

export function StatCard({ icon, label, value, accent = Brand.primary }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string; accent?: string }) {
  const colors = useAppColors();
  return <Card style={styles.statCard}><View style={[styles.iconBox, { backgroundColor: `${accent}18` }]}><Ionicons name={icon} size={19} color={accent} /></View><Text style={[styles.statValue, { color: colors.text }]}>{value}</Text><Text style={[styles.statLabel, { color: colors.textSecondary }]}>{label}</Text></Card>;
}

export function Avatar({ initials, color, size = 42 }: { initials: string; color: string; size?: number }) { return <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}><Text style={[styles.avatarText, { fontSize: size * 0.32 }]}>{initials}</Text></View>; }

export function EmptyState({ icon = 'folder-open-outline', title, message }: { icon?: keyof typeof Ionicons.glyphMap; title: string; message: string }) { const colors = useAppColors(); return <Card style={styles.empty}><Ionicons name={icon} size={34} color={Brand.primary} /><Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text><Text style={[styles.emptyMessage, { color: colors.textSecondary }]}>{message}</Text></Card>; }

export function DataState({ loading, error, onRetry, children }: PropsWithChildren<{ loading: boolean; error: Error | null; onRetry: () => void }>) {
  const colors = useAppColors();
  if (loading) return <View style={styles.dataState}><ActivityIndicator size="small" color={Brand.primary} /><Text style={[styles.dataStateText, { color: colors.textSecondary }]}>Loading your project…</Text></View>;
  if (error) return <Card style={styles.dataError}><Text style={[styles.emptyTitle, { color: colors.text }]}>Could not load this screen</Text><Text style={[styles.emptyMessage, { color: colors.textSecondary }]}>{error.message}</Text><Pressable onPress={onRetry} style={styles.retryButton}><Text style={styles.retryText}>Try again</Text></Pressable></Card>;
  return children;
}

export const styles = StyleSheet.create({
  safe: { flex: 1 }, content: { flex: 1, paddingHorizontal: 20 }, scroll: { paddingBottom: 112 }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: 14, paddingBottom: 22 }, headerCopy: { flex: 1 }, eyebrow: { color: Brand.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.3, marginBottom: 7 }, title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 }, subtitle: { fontSize: 14, lineHeight: 21, marginTop: 5 }, card: { borderRadius: 20, borderWidth: 1, padding: 16, shadowColor: '#1F2A5A', shadowOpacity: 0.04, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 1 }, sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 12 }, sectionText: { fontSize: 17, fontWeight: '800' }, action: { color: Brand.primary, fontSize: 13, fontWeight: '700' }, progressTrack: { height: 8, borderRadius: 8, overflow: 'hidden' }, progressFill: { height: '100%', borderRadius: 8 }, pill: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5, alignSelf: 'flex-start' }, pillText: { fontSize: 11, fontWeight: '800' }, statCard: { flex: 1, minWidth: 102, padding: 14 }, statValue: { fontSize: 22, fontWeight: '800', marginTop: 12 }, statLabel: { fontSize: 12, marginTop: 2 }, iconBox: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, avatar: { alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#FFFFFF', fontWeight: '800' }, empty: { alignItems: 'center', paddingVertical: 28 }, emptyTitle: { fontSize: 16, fontWeight: '800', marginTop: 10 }, emptyMessage: { textAlign: 'center', fontSize: 13, lineHeight: 19, marginTop: 5, maxWidth: 260 }, dataState: { alignItems: 'center', paddingVertical: 40, gap: 10 }, dataStateText: { fontSize: 13 }, dataError: { alignItems: 'center', paddingVertical: 28 }, retryButton: { backgroundColor: Brand.primary, borderRadius: 11, marginTop: 14, paddingHorizontal: 16, paddingVertical: 9 }, retryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
});
