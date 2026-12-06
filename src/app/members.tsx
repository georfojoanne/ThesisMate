import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/theme';
import { Avatar, Card, DataState, Header, Screen, SectionTitle, useAppColors } from '@/components/thesismate/ui';
import { useProjectData } from '@/hooks/use-project-data';

export default function MembersScreen() {
  const colors = useAppColors();
  const { members, loading, error, refresh, createQuickMember } = useProjectData();

  return (
    <Screen>
      <Header
        title="Members"
        subtitle="Your team, roles, and shared responsibilities."
        action={
          <Pressable onPress={() => void createQuickMember()} style={localStyles.add}>
            <Ionicons name="person-add-outline" size={20} color="#FFFFFF" />
          </Pressable>
        }
      />
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        <Card style={localStyles.team}>
          <View style={localStyles.avatarStack}>
            {members.slice(0, 4).map((member, index) => (
              <View key={member.id} style={[localStyles.stackItem, { marginLeft: index ? -8 : 0, zIndex: members.length - index }]}>
                <Avatar initials={member.initials} color={member.color} size={37} />
              </View>
            ))}
          </View>
          <View>
            <Text style={[localStyles.teamTitle, { color: colors.text }]}>{members.length} active members</Text>
            <Text style={[localStyles.teamSub, { color: colors.textSecondary }]}>Everyone has a role to play.</Text>
          </View>
        </Card>
        <SectionTitle title="Team directory" action="Manage" />
        {members.map((member) => (
          <Card key={member.id} style={localStyles.member}>
            <Avatar initials={member.initials} color={member.color} size={48} />
            <View style={localStyles.copy}>
              <Text style={[localStyles.name, { color: colors.text }]}>{member.name}</Text>
              <Text style={[localStyles.role, { color: Brand.primary }]}>{member.role}</Text>
              <Text style={[localStyles.responsibility, { color: colors.textSecondary }]}>{member.responsibility}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          </Card>
        ))}
      </DataState>
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  add: { width: 40, height: 40, borderRadius: 14, backgroundColor: Brand.primary, alignItems: 'center', justifyContent: 'center' },
  team: { flexDirection: 'row', alignItems: 'center', backgroundColor: Brand.softMint, borderColor: '#D5F0E9' },
  avatarStack: { flexDirection: 'row', marginRight: 14 },
  stackItem: { borderWidth: 2, borderColor: '#E8F8F4', borderRadius: 21 },
  teamTitle: { fontSize: 15, fontWeight: '800' },
  teamSub: { fontSize: 12, marginTop: 4 },
  member: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  copy: { flex: 1, marginLeft: 13 },
  name: { fontSize: 15, fontWeight: '800' },
  role: { fontSize: 11, fontWeight: '800', marginTop: 4 },
  responsibility: { fontSize: 12, marginTop: 3 },
});
