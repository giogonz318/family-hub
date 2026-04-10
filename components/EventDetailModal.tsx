import { Feather } from "@expo/vector-icons";
import React from "react";
import { Alert, Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { FinanceEvent } from "@/types";
import {
  formatAmount,
  formatFullDate,
  formatTime,
  getCategoryIcon,
  getCategoryLabel,
  getCategoryGroup,
} from "@/utils/helpers";

interface EventDetailModalProps {
  event: FinanceEvent | null;
  visible: boolean;
  onClose: () => void;
  onEdit: (event: FinanceEvent) => void;
  onDelete: (id: string) => void;
  onMarkPaid: (id: string) => void;
}

export function EventDetailModal({ event, visible, onClose, onEdit, onDelete, onMarkPaid }: EventDetailModalProps) {
  const colors = useColors();
  if (!event) return null;

  const isAppointment = event.eventType === "appointment";
  const group = getCategoryGroup(event.category);
  const groupColor =
    group === "kids" ? (colors as any).categoryKids :
    group === "self" ? (colors as any).categorySelf :
    group === "dog" ? (colors as any).categoryDog :
    colors.primary;

  const paidByColor = event.paidBy === "husband" ? colors.husband : event.paidBy === "wife" ? colors.wife : colors.mutedForeground;
  const paidByLabel = event.paidBy === "husband" ? "Husband" : event.paidBy === "wife" ? "Wife" : "Joint";

  const handleDelete = () => {
    Alert.alert("Remove Entry", `Remove "${event.title}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => { onDelete(event.id); onClose(); } },
    ]);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border, paddingTop: Platform.OS === "web" ? 67 : 16 }]}>
          <TouchableOpacity onPress={onClose} style={[styles.iconBtn, { backgroundColor: colors.muted }]}>
            <Feather name="x" size={18} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.mutedForeground }]}>
            {isAppointment ? "Appointment" : "Expense"}
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity onPress={() => { onEdit(event); onClose(); }} style={[styles.iconBtn, { backgroundColor: colors.muted }]}>
              <Feather name="edit-2" size={16} color={colors.foreground} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDelete} style={[styles.iconBtn, { backgroundColor: colors.destructive + "18" }]}>
              <Feather name="trash-2" size={16} color={colors.destructive} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Top accent */}
          <View style={[styles.accentBar, { backgroundColor: isAppointment ? groupColor : paidByColor }]} />

          {/* Hero */}
          <View style={styles.hero}>
            <View style={[styles.heroIcon, { backgroundColor: groupColor + "20" }]}>
              <Feather name={getCategoryIcon(event.category) as any} size={28} color={groupColor} />
            </View>
            <Text style={[styles.heroTitle, { color: colors.foreground }]}>{event.title}</Text>
            {!isAppointment && (
              <Text style={[styles.heroAmount, { color: colors.accent }]}>{formatAmount(event.amount)}</Text>
            )}
            {isAppointment && event.time && (
              <Text style={[styles.heroTime, { color: colors.accent }]}>{formatTime(event.time)}</Text>
            )}
          </View>

          {/* Status */}
          <View style={[styles.statusRow, {
            backgroundColor: event.isPaid ? colors.success + "18" : isAppointment ? groupColor + "18" : colors.accent + "18",
          }]}>
            <Feather
              name={event.isPaid ? "check-circle" : isAppointment ? "calendar" : "clock"}
              size={14}
              color={event.isPaid ? colors.success : isAppointment ? groupColor : colors.accent}
            />
            <Text style={{ fontSize: 13, fontWeight: "700", color: event.isPaid ? colors.success : isAppointment ? groupColor : colors.accent, letterSpacing: 0.3 }}>
              {event.isPaid ? "Paid" : isAppointment ? "Scheduled" : "Unpaid"}
            </Text>
          </View>

          {/* Details card */}
          <View style={[styles.detailCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Row icon="user" label="Paid By" colors={colors}>
              <View style={[styles.paidByPill, { backgroundColor: paidByColor + "18", borderColor: paidByColor + "40" }]}>
                <View style={[styles.dot, { backgroundColor: paidByColor }]} />
                <Text style={{ fontSize: 13, fontWeight: "700", color: paidByColor }}>{paidByLabel}</Text>
              </View>
            </Row>
            <Div colors={colors} />
            <Row icon={getCategoryIcon(event.category)} label="Category" value={getCategoryLabel(event.category)} colors={colors} />
            <Div colors={colors} />
            <Row icon="calendar" label="Date" value={formatFullDate(event.date)} colors={colors} />
            {event.time && (
              <>
                <Div colors={colors} />
                <Row icon="clock" label="Time" value={formatTime(event.time)} colors={colors} />
              </>
            )}
            {event.dueDate && (
              <>
                <Div colors={colors} />
                <Row icon="alert-circle" label="Due Date" value={formatFullDate(event.dueDate)} colors={colors} />
              </>
            )}
            {event.isRecurring && (
              <>
                <Div colors={colors} />
                <Row icon="repeat" label="Recurring" value={event.recurringInterval ? (event.recurringInterval.charAt(0).toUpperCase() + event.recurringInterval.slice(1)) : ""} colors={colors} />
              </>
            )}
            {(event.reminderDaysBefore || event.reminderMinutesBefore) && (
              <>
                <Div colors={colors} />
                <Row
                  icon="bell"
                  label="Reminder"
                  value={event.reminderDaysBefore ? `${event.reminderDaysBefore} day(s) before due` : `${event.reminderMinutesBefore} min before`}
                  colors={colors}
                />
              </>
            )}
            {event.notes && (
              <>
                <Div colors={colors} />
                <Row icon="file-text" label="Notes" value={event.notes} colors={colors} />
              </>
            )}
          </View>

          {!event.isPaid && !isAppointment && (
            <TouchableOpacity
              onPress={() => { onMarkPaid(event.id); onClose(); }}
              style={[styles.markPaidBtn, { backgroundColor: colors.success }]}
            >
              <Feather name="check-circle" size={17} color="#fff" />
              <Text style={styles.markPaidText}>Mark as Paid</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

function Row({ icon, label, value, colors, children }: { icon: string; label: string; value?: string; colors: any; children?: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Feather name={icon as any} size={14} color={colors.mutedForeground} />
        <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>{label}</Text>
      </View>
      {children || <Text style={[styles.rowValue, { color: colors.foreground }]} numberOfLines={2}>{value}</Text>}
    </View>
  );
}

function Div({ colors }: { colors: any }) {
  return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1 },
  headerTitle: { fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  content: { padding: 20, gap: 14 },
  accentBar: { height: 3, borderRadius: 2, marginBottom: 4 },
  hero: { alignItems: "center", gap: 8, paddingVertical: 8 },
  heroIcon: { width: 72, height: 72, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  heroTitle: { fontSize: 22, fontWeight: "700", textAlign: "center", letterSpacing: 0.2 },
  heroAmount: { fontSize: 38, fontWeight: "800", letterSpacing: 1 },
  heroTime: { fontSize: 32, fontWeight: "700", letterSpacing: 1 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 7, alignSelf: "center", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 24 },
  detailCard: { borderRadius: 18, borderWidth: 1, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 14 },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: 8, flex: 0.45 },
  rowLabel: { fontSize: 13 },
  rowValue: { fontSize: 13, fontWeight: "600", flex: 0.55, textAlign: "right" },
  divider: { height: 1, marginHorizontal: 14 },
  paidByPill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1, gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  markPaidBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 16, borderRadius: 16 },
  markPaidText: { color: "#fff", fontSize: 15, fontWeight: "800", letterSpacing: 0.3 },
});
