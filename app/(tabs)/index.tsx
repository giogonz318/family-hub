import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddEventModal } from "@/components/AddEventModal";
import { EventCard } from "@/components/EventCard";
import { EventDetailModal } from "@/components/EventDetailModal";
import { useFinance } from "@/context/FinanceContext";
import { useColors } from "@/hooks/useColors";
import { FinanceEvent } from "@/types";
import { formatAmount, getMonthName } from "@/utils/helpers";

type FilterType = "all" | "expenses" | "appointments" | "unpaid";

const { width: W } = Dimensions.get("window");
const BAR_WIDTH = W - 32 - 40; // card padding

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    events,
    addEvent,
    updateEvent,
    deleteEvent,
    markPaid,
    getMonthSummary,
    getUpcomingEvents,
    getAllTimeTotals,
  } = useFinance();

  const [addVisible, setAddVisible] = useState(false);
  const [editEvent, setEditEvent] = useState<FinanceEvent | undefined>();
  const [selectedEvent, setSelectedEvent] = useState<FinanceEvent | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterType>("all");

  const now = new Date();
  const summary = getMonthSummary(now.getFullYear(), now.getMonth());
  const upcoming = getUpcomingEvents();
  const allTime = getAllTimeTotals();

  const filteredEvents = events
    .filter((e) => {
      if (filter === "expenses") return e.eventType === "expense";
      if (filter === "appointments") return e.eventType === "appointment";
      if (filter === "unpaid") return !e.isPaid && e.eventType === "expense";
      return true;
    })
    .slice(0, 60);

  const onRefresh = async () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 700);
  };

  const handleEdit = (event: FinanceEvent) => {
    setEditEvent(event);
    setAddVisible(true);
  };

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  // Month split bar values
  const monthTotal = summary.totalSpent || 1;
  const hPct = summary.husbandSpent / monthTotal;
  const wPct = summary.wifeSpent / monthTotal;
  const jPct = summary.jointSpent / monthTotal;

  // All-time bars (scale each to their own max for visual clarity)
  const allTimeMax = Math.max(allTime.husband, allTime.wife, 1);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={filteredEvents}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
        }
        ListHeaderComponent={
          <View>
            {/* Hero Header */}
            <View style={[styles.heroHeader, { paddingTop: topInset + 8 }]}>
              <View>
                <Text style={[styles.overline, { color: colors.mutedForeground }]}>
                  {getMonthName(now.getMonth()).toUpperCase()} {now.getFullYear()}
                </Text>
                <Text style={[styles.heroTitle, { color: colors.foreground }]}>Family Hub</Text>
              </View>
              <TouchableOpacity
                onPress={() => { setEditEvent(undefined); setAddVisible(true); }}
                style={[styles.addBtn, { backgroundColor: colors.accent }]}
              >
                <Feather name="plus" size={20} color={colors.accentForeground} />
              </TouchableOpacity>
            </View>

            {/* Summary Cards */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.summaryRow}
            >
              <SummaryCard label="Total Spent" value={formatAmount(summary.totalSpent)} icon="trending-up" color={colors.accent} colors={colors} />
              <SummaryCard label="Husband" value={formatAmount(summary.husbandSpent)} icon="user" color={colors.husband} colors={colors} />
              <SummaryCard label="Wife" value={formatAmount(summary.wifeSpent)} icon="user" color={colors.wife} colors={colors} />
              <SummaryCard label="Unpaid" value={String(summary.unpaidCount)} icon="alert-circle" color={colors.destructive} colors={colors} />
              <SummaryCard label="Appts" value={String(summary.appointmentCount)} icon="calendar" color={(colors as any).categorySelf} colors={colors} />
            </ScrollView>

            {/* ── COUPLE SPENDING BAR ── */}
            <View style={[styles.coupleCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.coupleHeader}>
                <View style={[styles.sectionDot, { backgroundColor: colors.accent }]} />
                <Text style={[styles.coupleTitle, { color: colors.foreground }]}>This Month's Split</Text>
              </View>

              {summary.totalSpent > 0 ? (
                <>
                  {/* Husband row */}
                  <View style={styles.personBarRow}>
                    <View style={styles.personLabelCol}>
                      <View style={[styles.personAvatar, { backgroundColor: colors.husband + "20" }]}>
                        <Feather name="user" size={13} color={colors.husband} />
                      </View>
                      <View>
                        <Text style={[styles.personName, { color: colors.foreground }]}>Husband</Text>
                        <Text style={[styles.personPct, { color: colors.mutedForeground }]}>
                          {(hPct * 100).toFixed(0)}%
                        </Text>
                      </View>
                    </View>
                    <View style={styles.barAndAmount}>
                      <View style={[styles.barTrack, { backgroundColor: colors.husband + "18" }]}>
                        <View style={[styles.barFill, { width: BAR_WIDTH * hPct, backgroundColor: colors.husband }]} />
                      </View>
                      <Text style={[styles.personAmount, { color: colors.husband }]}>
                        {formatAmount(summary.husbandSpent)}
                      </Text>
                    </View>
                  </View>

                  {/* Wife row */}
                  <View style={styles.personBarRow}>
                    <View style={styles.personLabelCol}>
                      <View style={[styles.personAvatar, { backgroundColor: colors.wife + "20" }]}>
                        <Feather name="user" size={13} color={colors.wife} />
                      </View>
                      <View>
                        <Text style={[styles.personName, { color: colors.foreground }]}>Wife</Text>
                        <Text style={[styles.personPct, { color: colors.mutedForeground }]}>
                          {(wPct * 100).toFixed(0)}%
                        </Text>
                      </View>
                    </View>
                    <View style={styles.barAndAmount}>
                      <View style={[styles.barTrack, { backgroundColor: colors.wife + "18" }]}>
                        <View style={[styles.barFill, { width: BAR_WIDTH * wPct, backgroundColor: colors.wife }]} />
                      </View>
                      <Text style={[styles.personAmount, { color: colors.wife }]}>
                        {formatAmount(summary.wifeSpent)}
                      </Text>
                    </View>
                  </View>

                  {/* Joint row */}
                  {summary.jointSpent > 0 && (
                    <View style={styles.personBarRow}>
                      <View style={styles.personLabelCol}>
                        <View style={[styles.personAvatar, { backgroundColor: colors.mutedForeground + "20" }]}>
                          <Feather name="users" size={13} color={colors.mutedForeground} />
                        </View>
                        <View>
                          <Text style={[styles.personName, { color: colors.foreground }]}>Joint</Text>
                          <Text style={[styles.personPct, { color: colors.mutedForeground }]}>
                            {(jPct * 100).toFixed(0)}%
                          </Text>
                        </View>
                      </View>
                      <View style={styles.barAndAmount}>
                        <View style={[styles.barTrack, { backgroundColor: colors.mutedForeground + "18" }]}>
                          <View style={[styles.barFill, { width: BAR_WIDTH * jPct, backgroundColor: colors.mutedForeground }]} />
                        </View>
                        <Text style={[styles.personAmount, { color: colors.mutedForeground }]}>
                          {formatAmount(summary.jointSpent)}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Combined stacked bar */}
                  <View style={[styles.stackedBarTrack, { backgroundColor: colors.border }]}>
                    {hPct > 0 && (
                      <View style={{ flex: hPct, backgroundColor: colors.husband }} />
                    )}
                    {jPct > 0 && (
                      <View style={{ flex: jPct, backgroundColor: colors.mutedForeground + "aa" }} />
                    )}
                    {wPct > 0 && (
                      <View style={{ flex: wPct, backgroundColor: colors.wife }} />
                    )}
                  </View>
                </>
              ) : (
                <View style={styles.noData}>
                  <Feather name="bar-chart" size={20} color={colors.border} />
                  <Text style={[styles.noDataText, { color: colors.mutedForeground }]}>
                    No expenses recorded this month
                  </Text>
                </View>
              )}

              {/* All-time totals */}
              {allTime.total > 0 && (
                <View style={[styles.allTimeRow, { borderTopColor: colors.border }]}>
                  <Text style={[styles.allTimeLabel, { color: colors.mutedForeground }]}>ALL TIME</Text>
                  <View style={styles.allTimeAmounts}>
                    <View style={styles.allTimeItem}>
                      <View style={[styles.allTimeDot, { backgroundColor: colors.husband }]} />
                      <Text style={[styles.allTimeAmount, { color: colors.husband }]}>
                        {formatAmount(allTime.husband)}
                      </Text>
                    </View>
                    <Text style={[styles.allTimeVs, { color: colors.border }]}>vs</Text>
                    <View style={styles.allTimeItem}>
                      <View style={[styles.allTimeDot, { backgroundColor: colors.wife }]} />
                      <Text style={[styles.allTimeAmount, { color: colors.wife }]}>
                        {formatAmount(allTime.wife)}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* Upcoming section */}
            {upcoming.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View style={[styles.sectionDot, { backgroundColor: colors.accent }]} />
                  <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Coming Up</Text>
                  <Text style={[styles.sectionCount, { color: colors.mutedForeground }]}>{upcoming.length}</Text>
                </View>
                {upcoming.slice(0, 4).map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onPress={() => setSelectedEvent(event)}
                    onMarkPaid={() => markPaid(event.id)}
                  />
                ))}
              </View>
            )}

            {/* Filter bar */}
            <View style={[styles.filterBar, { borderBottomColor: colors.border, borderTopColor: colors.border }]}>
              <View style={styles.sectionHeader}>
                <View style={[styles.sectionDot, { backgroundColor: colors.mutedForeground }]} />
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>All Entries</Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters}>
                {([
                  { key: "all", label: "All" },
                  { key: "expenses", label: "Expenses" },
                  { key: "appointments", label: "Appts" },
                  { key: "unpaid", label: "Unpaid" },
                ] as { key: FilterType; label: string }[]).map((f) => (
                  <TouchableOpacity
                    key={f.key}
                    onPress={() => setFilter(f.key)}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: filter === f.key ? colors.accent : colors.muted,
                        borderColor: filter === f.key ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text style={{
                      fontSize: 12,
                      fontWeight: "700",
                      letterSpacing: 0.3,
                      color: filter === f.key ? colors.accentForeground : colors.mutedForeground,
                    }}>
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <EventCard
            event={item}
            onPress={() => setSelectedEvent(item)}
            onMarkPaid={() => markPaid(item.id)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.muted }]}>
              <Feather name="inbox" size={32} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Nothing here</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Tap + to add an expense or appointment
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: bottomInset + 100 }}
        showsVerticalScrollIndicator={false}
      />

      <AddEventModal
        visible={addVisible}
        onClose={() => { setAddVisible(false); setEditEvent(undefined); }}
        onSave={editEvent ? (data) => updateEvent(editEvent.id, data) : addEvent}
        editEvent={editEvent}
      />

      <EventDetailModal
        event={selectedEvent}
        visible={!!selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onEdit={handleEdit}
        onDelete={deleteEvent}
        onMarkPaid={markPaid}
      />
    </View>
  );
}

function SummaryCard({ label, value, icon, color, colors }: { label: string; value: string; icon: string; color: string; colors: any }) {
  return (
    <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.summaryIconWrap, { backgroundColor: color + "18" }]}>
        <Feather name={icon as any} size={14} color={color} />
      </View>
      <Text style={[styles.summaryValue, { color: colors.foreground }]} numberOfLines={1}>{value}</Text>
      <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heroHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 22,
    paddingBottom: 18,
  },
  overline: { fontSize: 10, fontWeight: "800", letterSpacing: 1.5, marginBottom: 3 },
  heroTitle: { fontSize: 32, fontWeight: "800", letterSpacing: -0.5 },
  addBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },

  summaryRow: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  summaryCard: { width: 118, padding: 14, borderRadius: 18, borderWidth: 1, gap: 7 },
  summaryIconWrap: { width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  summaryValue: { fontSize: 17, fontWeight: "800", letterSpacing: -0.3 },
  summaryLabel: { fontSize: 11, fontWeight: "500" },

  // Couple card
  coupleCard: {
    marginHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    marginBottom: 20,
    gap: 14,
  },
  coupleHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  coupleTitle: { fontSize: 15, fontWeight: "700", letterSpacing: 0.2 },

  personBarRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  personLabelCol: { flexDirection: "row", alignItems: "center", gap: 8, width: 80 },
  personAvatar: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  personName: { fontSize: 12, fontWeight: "700" },
  personPct: { fontSize: 10, fontWeight: "600" },
  barAndAmount: { flex: 1, gap: 4 },
  barTrack: { height: 8, borderRadius: 4, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 4 },
  personAmount: { fontSize: 13, fontWeight: "800", letterSpacing: 0.3 },

  stackedBarTrack: {
    flexDirection: "row",
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    marginTop: 2,
  },

  noData: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  noDataText: { fontSize: 13, fontWeight: "500" },

  allTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 12,
    borderTopWidth: 1,
    marginTop: 2,
  },
  allTimeLabel: { fontSize: 9, fontWeight: "800", letterSpacing: 1.5 },
  allTimeAmounts: { flexDirection: "row", alignItems: "center", gap: 10 },
  allTimeItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  allTimeDot: { width: 7, height: 7, borderRadius: 3.5 },
  allTimeAmount: { fontSize: 14, fontWeight: "800" },
  allTimeVs: { fontSize: 11, fontWeight: "600" },

  section: { marginBottom: 16 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, marginBottom: 10 },
  sectionDot: { width: 5, height: 5, borderRadius: 2.5 },
  sectionTitle: { fontSize: 16, fontWeight: "700", letterSpacing: 0.2, flex: 1 },
  sectionCount: { fontSize: 13, fontWeight: "600" },

  filterBar: { paddingTop: 16, paddingBottom: 10, borderTopWidth: 1, borderBottomWidth: 1, marginBottom: 8 },
  filters: { paddingHorizontal: 16, marginTop: 10 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 24, borderWidth: 1, marginRight: 7 },

  empty: { alignItems: "center", paddingVertical: 52, gap: 12 },
  emptyIcon: { width: 72, height: 72, borderRadius: 22, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  emptyTitle: { fontSize: 17, fontWeight: "700" },
  emptyText: { fontSize: 13, textAlign: "center", paddingHorizontal: 40 },
});
