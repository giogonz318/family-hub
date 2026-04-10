import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EventCard } from "@/components/EventCard";
import { EventDetailModal } from "@/components/EventDetailModal";
import { useFinance } from "@/context/FinanceContext";
import { useColors } from "@/hooks/useColors";
import { FinanceEvent } from "@/types";
import {
  getDaysInMonth,
  getFirstDayOfMonth,
  getMonthName,
  toDateString,
} from "@/utils/helpers";

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

export default function CalendarScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { events, deleteEvent, markPaid, updateEvent } = useFinance();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(toDateString(now));
  const [selectedEvent, setSelectedEvent] = useState<FinanceEvent | null>(null);

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const todayStr = toDateString(now);

  const getEventsForDay = (day: number): FinanceEvent[] => {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return events.filter((e) => {
      const d = (e.dueDate || e.date).split("T")[0];
      return d === dateStr;
    });
  };

  const selectedEvents = events
    .filter((e) => (e.dueDate || e.date).split("T")[0] === selectedDate)
    .sort((a, b) => {
      if (a.time && b.time) return a.time.localeCompare(b.time);
      if (a.time) return -1;
      if (b.time) return 1;
      return 0;
    });

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const calendarDays: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottomInset + 100 }}>
        <View style={{ paddingTop: topInset + 8 }}>
          {/* Month Navigator */}
          <View style={styles.monthNav}>
            <TouchableOpacity onPress={prevMonth} style={[styles.navBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="chevron-left" size={18} color={colors.foreground} />
            </TouchableOpacity>
            <View style={{ alignItems: "center" }}>
              <Text style={[styles.overline, { color: colors.mutedForeground }]}>CALENDAR</Text>
              <Text style={[styles.monthTitle, { color: colors.foreground }]}>
                {getMonthName(month)} {year}
              </Text>
            </View>
            <TouchableOpacity onPress={nextMonth} style={[styles.navBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="chevron-right" size={18} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          {/* Calendar Grid */}
          <View style={[styles.calendarCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {/* Day labels */}
            <View style={styles.dayLabels}>
              {DAY_LABELS.map((d, i) => (
                <Text key={i} style={[styles.dayLabel, { color: colors.mutedForeground }]}>{d}</Text>
              ))}
            </View>

            {/* Days */}
            <View style={styles.daysGrid}>
              {calendarDays.map((day, idx) => {
                if (!day) return <View key={`e-${idx}`} style={styles.dayCell} />;

                const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const dayEvents = getEventsForDay(day);
                const isToday = dateStr === todayStr;
                const isSelected = dateStr === selectedDate;
                const hasAppt = dayEvents.some((e) => e.eventType === "appointment");
                const hasUnpaid = dayEvents.some((e) => !e.isPaid && e.eventType === "expense");
                const hasPaid = dayEvents.some((e) => e.isPaid);

                return (
                  <TouchableOpacity
                    key={day}
                    onPress={() => setSelectedDate(dateStr)}
                    style={[
                      styles.dayCell,
                      isSelected && { backgroundColor: colors.accent, borderRadius: 13 },
                    ]}
                  >
                    <Text style={[
                      styles.dayNum,
                      { color: isSelected ? colors.accentForeground : isToday ? colors.accent : colors.foreground },
                      isToday && !isSelected && styles.todayNum,
                    ]}>
                      {day}
                    </Text>
                    {dayEvents.length > 0 && (
                      <View style={styles.dotsRow}>
                        {hasUnpaid && <View style={[styles.dot, { backgroundColor: isSelected ? colors.accentForeground : colors.destructive }]} />}
                        {hasAppt && <View style={[styles.dot, { backgroundColor: isSelected ? colors.accentForeground : (colors as any).categorySelf }]} />}
                        {hasPaid && !hasUnpaid && <View style={[styles.dot, { backgroundColor: isSelected ? colors.accentForeground : colors.success }]} />}
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Legend */}
          <View style={styles.legend}>
            {[
              { color: colors.destructive, label: "Unpaid" },
              { color: (colors as any).categorySelf, label: "Appt" },
              { color: colors.success, label: "Paid" },
            ].map(({ color, label }) => (
              <View key={label} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: color }]} />
                <Text style={[styles.legendText, { color: colors.mutedForeground }]}>{label}</Text>
              </View>
            ))}
          </View>

          {/* Selected day events */}
          <View style={styles.daySection}>
            <View style={styles.daySectionHeader}>
              <View style={[styles.sectionDot, { backgroundColor: colors.accent }]} />
              <Text style={[styles.daySectionTitle, { color: colors.foreground }]}>
                {selectedDate === todayStr ? "Today" : selectedDate}
              </Text>
              {selectedEvents.length > 0 && (
                <Text style={[styles.eventCount, { color: colors.mutedForeground }]}>
                  {selectedEvents.length} event{selectedEvents.length !== 1 ? "s" : ""}
                </Text>
              )}
            </View>

            {selectedEvents.length === 0 ? (
              <View style={[styles.emptyDay, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="calendar" size={26} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Nothing scheduled</Text>
              </View>
            ) : (
              selectedEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onPress={() => setSelectedEvent(event)}
                  onMarkPaid={() => markPaid(event.id)}
                />
              ))
            )}
          </View>
        </View>
      </ScrollView>

      <EventDetailModal
        event={selectedEvent}
        visible={!!selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onEdit={() => {}}
        onDelete={deleteEvent}
        onMarkPaid={markPaid}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  monthNav: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 16 },
  overline: { fontSize: 9, fontWeight: "800", letterSpacing: 1.5, marginBottom: 2 },
  monthTitle: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  navBtn: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  calendarCard: { marginHorizontal: 16, borderRadius: 20, borderWidth: 1, padding: 14, marginBottom: 12 },
  dayLabels: { flexDirection: "row", justifyContent: "space-around", marginBottom: 10 },
  dayLabel: { width: "14.28%", textAlign: "center", fontSize: 11, fontWeight: "700", letterSpacing: 0.5 },
  daysGrid: { flexDirection: "row", flexWrap: "wrap" },
  dayCell: { width: "14.28%", aspectRatio: 1, alignItems: "center", justifyContent: "center", gap: 2 },
  dayNum: { fontSize: 13, fontWeight: "500" },
  todayNum: { fontWeight: "800" },
  dotsRow: { flexDirection: "row", gap: 2 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  legend: { flexDirection: "row", gap: 16, paddingHorizontal: 22, marginBottom: 20 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 3.5 },
  legendText: { fontSize: 11, fontWeight: "600" },
  daySection: { gap: 6 },
  daySectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, marginBottom: 8 },
  sectionDot: { width: 5, height: 5, borderRadius: 2.5 },
  daySectionTitle: { fontSize: 16, fontWeight: "700", letterSpacing: 0.1, flex: 1 },
  eventCount: { fontSize: 13, fontWeight: "600" },
  emptyDay: { marginHorizontal: 16, borderRadius: 16, borderWidth: 1, padding: 28, alignItems: "center", gap: 8 },
  emptyText: { fontSize: 13, fontWeight: "500" },
});
