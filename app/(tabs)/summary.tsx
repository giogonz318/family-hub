import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { Dimensions, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useFinance } from "@/context/FinanceContext";
import { useColors } from "@/hooks/useColors";
import { EventCategory } from "@/types";
import {
  formatAmount,
  getCategoryIcon,
  getCategoryLabel,
  getCategoryGroup,
  getMonthName,
} from "@/utils/helpers";

const { width: W } = Dimensions.get("window");
const BAR_MAX = W - 200;

export default function SummaryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { getMonthSummary, getEventsForMonth, getMonthlyHistory, getAllTimeTotals } = useFinance();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const summary = getMonthSummary(year, month);
  const monthEvents = getEventsForMonth(year, month);
  const history = getMonthlyHistory(12);
  const allTime = getAllTimeTotals();

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear((y) => y - 1); } else setMonth((m) => m - 1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear((y) => y + 1); } else setMonth((m) => m + 1); };

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const maxCat = Math.max(...Object.values(summary.byCategory), 1);
  const sortedCats = Object.entries(summary.byCategory).sort(([, a], [, b]) => b - a).slice(0, 8);

  const monthTotal = summary.totalSpent || 1;
  const husbandPct = summary.husbandSpent / monthTotal;
  const wifePct = summary.wifeSpent / monthTotal;
  const jointPct = summary.jointSpent / monthTotal;

  const expenseCount = monthEvents.filter((e) => e.eventType === "expense").length;
  const apptCount = monthEvents.filter((e) => e.eventType === "appointment").length;
  const paidCount = monthEvents.filter((e) => e.isPaid).length;

  // history max for bar scaling
  const histMax = Math.max(...history.map((h) => h.totalSpent), 1);
  const allTimeMax = Math.max(allTime.husband, allTime.wife, 1);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: bottomInset + 100 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ paddingTop: topInset + 8 }}>
        {/* Month nav */}
        <View style={styles.monthNav}>
          <TouchableOpacity onPress={prevMonth} style={[styles.navBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="chevron-left" size={18} color={colors.foreground} />
          </TouchableOpacity>
          <View style={{ alignItems: "center" }}>
            <Text style={[styles.overline, { color: colors.mutedForeground }]}>MONTHLY REPORT</Text>
            <Text style={[styles.monthTitle, { color: colors.foreground }]}>{getMonthName(month)} {year}</Text>
          </View>
          <TouchableOpacity onPress={nextMonth} style={[styles.navBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="chevron-right" size={18} color={colors.foreground} />
          </TouchableOpacity>
        </View>

        {/* Hero total card */}
        <View style={[styles.heroCard, { backgroundColor: colors.accent }]}>
          <Text style={[styles.heroLabel, { color: colors.accentForeground + "bb" }]}>TOTAL SPENT</Text>
          <Text style={[styles.heroAmount, { color: colors.accentForeground }]}>{formatAmount(summary.totalSpent)}</Text>
          <View style={styles.heroPills}>
            <HeroPill icon="dollar-sign" label={`${expenseCount} expenses`} accentFg={colors.accentForeground} />
            <HeroPill icon="calendar" label={`${apptCount} appts`} accentFg={colors.accentForeground} />
            <HeroPill icon="check" label={`${paidCount} paid`} accentFg={colors.accentForeground} />
          </View>
        </View>

        {/* ── SPENDING SPLIT CARD ── */}
        <SectionCard title="Spending Split" colors={colors}>
          {summary.totalSpent > 0 ? (
            <>
              {/* Husband */}
              <PersonBarRow
                name="Husband"
                amount={summary.husbandSpent}
                pct={husbandPct}
                color={colors.husband}
                colors={colors}
                icon="user"
              />
              {/* Wife */}
              <PersonBarRow
                name="Wife"
                amount={summary.wifeSpent}
                pct={wifePct}
                color={colors.wife}
                colors={colors}
                icon="user"
              />
              {/* Joint */}
              {summary.jointSpent > 0 && (
                <PersonBarRow
                  name="Joint"
                  amount={summary.jointSpent}
                  pct={jointPct}
                  color={colors.mutedForeground}
                  colors={colors}
                  icon="users"
                />
              )}

              {/* Stacked bar */}
              <View style={[styles.stackedBar, { backgroundColor: colors.border }]}>
                {husbandPct > 0 && <View style={{ flex: husbandPct, backgroundColor: colors.husband }} />}
                {jointPct > 0 && <View style={{ flex: jointPct, backgroundColor: colors.mutedForeground + "99" }} />}
                {wifePct > 0 && <View style={{ flex: wifePct, backgroundColor: colors.wife }} />}
              </View>
            </>
          ) : (
            <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>No expenses this month</Text>
          )}
        </SectionCard>

        {/* By category */}
        {sortedCats.length > 0 && (
          <SectionCard title="By Category" colors={colors}>
            <View style={{ gap: 14 }}>
              {sortedCats.map(([cat, amount]) => {
                const group = getCategoryGroup(cat as EventCategory);
                const catColor =
                  group === "kids" ? (colors as any).categoryKids :
                  group === "self" ? (colors as any).categorySelf :
                  group === "dog" ? (colors as any).categoryDog :
                  colors.accent;
                const barW = Math.max(((amount / maxCat) * BAR_MAX), 8);
                return (
                  <View key={cat} style={styles.catRow}>
                    <View style={[styles.catIcon, { backgroundColor: catColor + "18" }]}>
                      <Feather name={getCategoryIcon(cat as EventCategory) as any} size={13} color={catColor} />
                    </View>
                    <Text style={[styles.catLabel, { color: colors.foreground }]} numberOfLines={1}>
                      {getCategoryLabel(cat as EventCategory)}
                    </Text>
                    <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <View style={[styles.catBarTrack, { backgroundColor: catColor + "20" }]}>
                        <View style={[styles.catBarFill, { width: barW, backgroundColor: catColor }]} />
                      </View>
                      <Text style={[styles.catAmount, { color: colors.foreground }]}>{formatAmount(amount)}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </SectionCard>
        )}

        {/* Appointments summary */}
        {apptCount > 0 && (
          <SectionCard title="Appointments" colors={colors}>
            {monthEvents
              .filter((e) => e.eventType === "appointment")
              .slice(0, 6)
              .map((e) => {
                const group = getCategoryGroup(e.category);
                const catColor =
                  group === "kids" ? (colors as any).categoryKids :
                  group === "self" ? (colors as any).categorySelf :
                  group === "dog" ? (colors as any).categoryDog :
                  colors.accent;
                const pColor = e.paidBy === "husband" ? colors.husband : e.paidBy === "wife" ? colors.wife : colors.mutedForeground;
                return (
                  <View key={e.id} style={[styles.apptRow, { borderBottomColor: colors.border }]}>
                    <View style={[styles.apptIcon, { backgroundColor: catColor + "18" }]}>
                      <Feather name={getCategoryIcon(e.category) as any} size={13} color={catColor} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.apptTitle, { color: colors.foreground }]} numberOfLines={1}>{e.title}</Text>
                      <Text style={[styles.apptDate, { color: colors.mutedForeground }]}>
                        {e.date}{e.time ? ` · ${e.time}` : ""}
                      </Text>
                    </View>
                    <View style={[styles.paidByBadge, { backgroundColor: pColor + "20" }]}>
                      <Text style={{ fontSize: 10, fontWeight: "700", color: pColor }}>
                        {e.paidBy === "husband" ? "H" : e.paidBy === "wife" ? "W" : "J"}
                      </Text>
                    </View>
                  </View>
                );
              })}
          </SectionCard>
        )}

        {/* ── ALL-TIME TOTALS ── */}
        {allTime.total > 0 && (
          <SectionCard title="All-Time Totals" colors={colors}>
            <View style={styles.allTimeHero}>
              <Text style={[styles.allTimeTotal, { color: colors.foreground }]}>{formatAmount(allTime.total)}</Text>
              <Text style={[styles.allTimeSub, { color: colors.mutedForeground }]}>total recorded spending</Text>
            </View>
            <PersonBarRow
              name="Husband"
              amount={allTime.husband}
              pct={allTime.husband / allTimeMax}
              color={colors.husband}
              colors={colors}
              icon="user"
              wide
            />
            <PersonBarRow
              name="Wife"
              amount={allTime.wife}
              pct={allTime.wife / allTimeMax}
              color={colors.wife}
              colors={colors}
              icon="user"
              wide
            />
            {allTime.joint > 0 && (
              <PersonBarRow
                name="Joint"
                amount={allTime.joint}
                pct={allTime.joint / allTimeMax}
                color={colors.mutedForeground}
                colors={colors}
                icon="users"
                wide
              />
            )}
          </SectionCard>
        )}

        {/* ── MONTHLY HISTORY ── */}
        {history.length > 0 && (
          <SectionCard title="Monthly History" colors={colors}>
            <View style={styles.historyHeader}>
              <Text style={[styles.historyColLabel, { color: colors.mutedForeground, flex: 1 }]}>Month</Text>
              <Text style={[styles.historyColLabel, { color: colors.husband }]}>Husband</Text>
              <Text style={[styles.historyColLabel, { color: colors.wife }]}>Wife</Text>
              <Text style={[styles.historyColLabel, { color: colors.foreground }]}>Total</Text>
            </View>
            <View style={[styles.historyDivider, { backgroundColor: colors.border }]} />
            {history.map((entry, idx) => {
              const isCurrentMonth = entry.year === now.getFullYear() && entry.month === now.getMonth();
              const barH = Math.max((entry.husbandSpent / histMax) * 32, 2);
              const barW = Math.max((entry.wifeSpent / histMax) * 32, 2);
              return (
                <View key={`${entry.year}-${entry.month}`}>
                  <View style={[styles.historyRow, isCurrentMonth && { backgroundColor: colors.accent + "0c", borderRadius: 10 }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.historyMonth, { color: isCurrentMonth ? colors.accent : colors.foreground }]}>
                        {getMonthName(entry.month).slice(0, 3)} {entry.year !== now.getFullYear() ? entry.year : ""}
                      </Text>
                      {isCurrentMonth && (
                        <View style={[styles.currentBadge, { backgroundColor: colors.accent + "20" }]}>
                          <Text style={[styles.currentText, { color: colors.accent }]}>Now</Text>
                        </View>
                      )}
                    </View>
                    {/* Mini bars */}
                    <View style={styles.historyAmtCol}>
                      <View style={[styles.miniBar, { height: barH, backgroundColor: colors.husband }]} />
                      <Text style={[styles.historyAmt, { color: colors.husband }]}>
                        {entry.husbandSpent > 0 ? formatAmount(entry.husbandSpent) : "—"}
                      </Text>
                    </View>
                    <View style={styles.historyAmtCol}>
                      <View style={[styles.miniBar, { height: barW, backgroundColor: colors.wife }]} />
                      <Text style={[styles.historyAmt, { color: colors.wife }]}>
                        {entry.wifeSpent > 0 ? formatAmount(entry.wifeSpent) : "—"}
                      </Text>
                    </View>
                    <View style={styles.historyAmtCol}>
                      <Text style={[styles.historyTotal, { color: colors.foreground }]}>
                        {formatAmount(entry.totalSpent)}
                      </Text>
                    </View>
                  </View>
                  {idx < history.length - 1 && (
                    <View style={[styles.historyDivider, { backgroundColor: colors.border }]} />
                  )}
                </View>
              );
            })}
          </SectionCard>
        )}

        {monthEvents.length === 0 && history.length === 0 && (
          <View style={styles.empty}>
            <Feather name="bar-chart-2" size={44} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No data recorded yet</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function PersonBarRow({
  name, amount, pct, color, colors, icon, wide,
}: {
  name: string; amount: number; pct: number; color: string; colors: any; icon: string; wide?: boolean;
}) {
  const barW = Math.max((BAR_MAX - (wide ? 0 : 20)) * pct, 4);
  return (
    <View style={styles.personRow}>
      <View style={styles.personLabelCol}>
        <View style={[styles.personAvatar, { backgroundColor: color + "20" }]}>
          <Feather name={icon as any} size={12} color={color} />
        </View>
        <View>
          <Text style={[styles.personName, { color: colors.foreground }]}>{name}</Text>
          <Text style={[styles.personPct, { color: colors.mutedForeground }]}>{(pct * 100).toFixed(0)}%</Text>
        </View>
      </View>
      <View style={styles.personBarCol}>
        <View style={[styles.barTrack, { backgroundColor: color + "18" }]}>
          <View style={[styles.barFill, { width: barW, backgroundColor: color }]} />
        </View>
        <Text style={[styles.personAmount, { color }]}>{formatAmount(amount)}</Text>
      </View>
    </View>
  );
}

function SectionCard({ title, colors, children }: { title: string; colors: any; children: React.ReactNode }) {
  return (
    <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.sectionHeaderRow}>
        <View style={[styles.sectionAccent, { backgroundColor: colors.accent }]} />
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function HeroPill({ icon, label, accentFg }: { icon: string; label: string; accentFg: string }) {
  return (
    <View style={[styles.heroPill, { backgroundColor: "rgba(0,0,0,0.12)" }]}>
      <Feather name={icon as any} size={11} color={accentFg + "cc"} />
      <Text style={[styles.heroPillText, { color: accentFg + "cc" }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  monthNav: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 20 },
  overline: { fontSize: 9, fontWeight: "800", letterSpacing: 1.5, marginBottom: 2 },
  monthTitle: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  navBtn: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  heroCard: { marginHorizontal: 16, borderRadius: 22, padding: 22, marginBottom: 14, gap: 4 },
  heroLabel: { fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  heroAmount: { fontSize: 44, fontWeight: "900", letterSpacing: -1, marginBottom: 8 },
  heroPills: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  heroPill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  heroPillText: { fontSize: 11, fontWeight: "700" },

  sectionCard: { marginHorizontal: 16, borderRadius: 20, borderWidth: 1, padding: 18, marginBottom: 12, gap: 14 },
  sectionHeaderRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionAccent: { width: 3, height: 16, borderRadius: 2 },
  sectionTitle: { fontSize: 16, fontWeight: "700", letterSpacing: 0.2 },

  // Split bar
  stackedBar: { flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden", marginTop: 4 },

  // Person rows (shared by split & all-time)
  personRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  personLabelCol: { flexDirection: "row", alignItems: "center", gap: 7, width: 88 },
  personAvatar: { width: 26, height: 26, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  personName: { fontSize: 12, fontWeight: "700" },
  personPct: { fontSize: 10, fontWeight: "600" },
  personBarCol: { flex: 1, gap: 4 },
  barTrack: { height: 8, borderRadius: 4, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 4 },
  personAmount: { fontSize: 13, fontWeight: "800" },

  // Categories
  catRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  catIcon: { width: 30, height: 30, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  catLabel: { fontSize: 13, fontWeight: "500", width: 88 },
  catBarTrack: { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  catBarFill: { height: "100%", borderRadius: 4 },
  catAmount: { fontSize: 13, fontWeight: "700", minWidth: 64, textAlign: "right" },

  // Appointments
  apptRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1 },
  apptIcon: { width: 30, height: 30, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  apptTitle: { fontSize: 13, fontWeight: "600" },
  apptDate: { fontSize: 11, fontWeight: "500" },
  paidByBadge: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },

  // All-time
  allTimeHero: { alignItems: "center", paddingVertical: 4 },
  allTimeTotal: { fontSize: 34, fontWeight: "900", letterSpacing: -1 },
  allTimeSub: { fontSize: 11, fontWeight: "600", marginTop: 2 },

  // History
  historyHeader: { flexDirection: "row", alignItems: "center", paddingBottom: 4 },
  historyColLabel: { fontSize: 10, fontWeight: "800", letterSpacing: 0.8, minWidth: 72, textAlign: "right" },
  historyDivider: { height: 1, marginVertical: 2 },
  historyRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 4, gap: 4 },
  historyMonth: { fontSize: 13, fontWeight: "700" },
  currentBadge: { alignSelf: "flex-start", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginTop: 2 },
  currentText: { fontSize: 9, fontWeight: "800", letterSpacing: 0.5 },
  historyAmtCol: { minWidth: 72, alignItems: "flex-end", gap: 2 },
  miniBar: { width: 14, borderRadius: 3, alignSelf: "flex-end" },
  historyAmt: { fontSize: 12, fontWeight: "700", textAlign: "right" },
  historyTotal: { fontSize: 13, fontWeight: "800", textAlign: "right" },

  empty: { alignItems: "center", paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 14, fontWeight: "500" },
});
