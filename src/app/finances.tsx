import {
    Card,
    Header,
    Screen,
    SectionTitle,
    StatCard,
    useAppColors,
} from "@/components/thesismate/ui";
import { Brand } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

export default function FinancesScreen() {
  const colors = useAppColors();
  return (
    <Screen>
      <Header
        title="Finances"
        subtitle="A clear view of your group’s project budget."
        action={
          <View style={localStyles.more}>
            <Ionicons
              name="ellipsis-horizontal"
              size={20}
              color={colors.text}
            />
          </View>
        }
      />
      <Card style={localStyles.balance}>
        <View>
          <Text style={[localStyles.label, { color: colors.textSecondary }]}>
            REMAINING BALANCE
          </Text>
          <Text style={[localStyles.value, { color: colors.text }]}>
            ₱2,420.00
          </Text>
          <Text style={[localStyles.caption, { color: colors.textSecondary }]}>
            of ₱6,000.00 total contributions
          </Text>
        </View>
        <Ionicons name="wallet-outline" size={34} color={Brand.primary} />
      </Card>
      <View style={localStyles.stats}>
        <StatCard
          icon="arrow-down-circle-outline"
          value="₱6k"
          label="Contributions"
          accent={Brand.mint}
        />
        <StatCard
          icon="arrow-up-circle-outline"
          value="₱3.5k"
          label="Expenses"
          accent={Brand.coral}
        />
      </View>
      <SectionTitle title="Recent activity" action="View ledger" />
      <Card>
        {[
          ["Avery Mendoza", "Contribution", "+₱1,500", "today", Brand.mint],
          ["Printing credits", "Materials", "−₱600", "yesterday", Brand.coral],
          ["Jordan Lim", "Contribution", "+₱1,500", "Dec 03", Brand.mint],
          ["Poster board", "Materials", "−₱225", "Dec 01", Brand.coral],
        ].map(([name, type, amount, date, color]) => (
          <View key={`${name}-${date}`} style={localStyles.row}>
            <View
              style={[
                localStyles.activityIcon,
                { backgroundColor: `${color}18` },
              ]}
            >
              <Ionicons
                name={type === "Materials" ? "cart-outline" : "person-outline"}
                size={17}
                color={color}
              />
            </View>
            <View style={localStyles.rowCopy}>
              <Text style={[localStyles.rowName, { color: colors.text }]}>
                {name}
              </Text>
              <Text
                style={[localStyles.rowType, { color: colors.textSecondary }]}
              >
                {type} · {date}
              </Text>
            </View>
            <Text style={[localStyles.amount, { color }]}>{amount}</Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
const localStyles = StyleSheet.create({
  more: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  balance: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Brand.softPrimary,
    borderColor: "#DDE1FF",
  },
  label: { fontSize: 10, letterSpacing: 1, fontWeight: "800" },
  value: { fontSize: 29, fontWeight: "900", marginTop: 6 },
  caption: { fontSize: 12, marginTop: 4 },
  stats: { flexDirection: "row", gap: 9, marginTop: 12 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#EFF0F5",
  },
  activityIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },
  rowCopy: { flex: 1 },
  rowName: { fontSize: 13, fontWeight: "800" },
  rowType: { fontSize: 11, marginTop: 3 },
  amount: { fontSize: 13, fontWeight: "800" },
});
