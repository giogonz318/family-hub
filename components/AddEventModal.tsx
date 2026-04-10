import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";
import { EventCategory, EventType, FinanceEvent, PaidBy } from "@/types";
import {
  ALL_CATEGORIES,
  CATEGORY_GROUPS,
  getCategoryIcon,
  getCategoryLabel,
  getCategoryGroup,
  toDateString,
} from "@/utils/helpers";

interface AddEventModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (event: Omit<FinanceEvent, "id" | "createdAt">) => void;
  editEvent?: FinanceEvent;
}

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export function AddEventModal({ visible, onClose, onSave, editEvent }: AddEventModalProps) {
  const colors = useColors();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  const [eventType, setEventType] = useState<EventType>("expense");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<EventCategory>("bill");
  const [selectedGroup, setSelectedGroup] = useState("finance");
  const [paidBy, setPaidBy] = useState<PaidBy>("husband");
  const [date, setDate] = useState(toDateString(new Date()));
  const [time, setTime] = useState("09:00");
  const [dueDate, setDueDate] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState<"weekly" | "monthly" | "yearly">("monthly");
  const [notes, setNotes] = useState("");
  const [reminderDays, setReminderDays] = useState("3");
  const [reminderMins, setReminderMins] = useState("30");
  const [hasReminder, setHasReminder] = useState(false);
  const [isPaid, setIsPaid] = useState(false);

  useEffect(() => {
    if (visible) {
      if (editEvent) {
        setEventType(editEvent.eventType);
        setTitle(editEvent.title);
        setAmount(editEvent.amount > 0 ? editEvent.amount.toString() : "");
        setCategory(editEvent.category);
        setSelectedGroup(getCategoryGroup(editEvent.category));
        setPaidBy(editEvent.paidBy);
        setDate(editEvent.date.split("T")[0]);
        setTime(editEvent.time || "09:00");
        setDueDate(editEvent.dueDate?.split("T")[0] || "");
        setIsRecurring(editEvent.isRecurring);
        setRecurringInterval(editEvent.recurringInterval || "monthly");
        setNotes(editEvent.notes || "");
        setReminderDays(editEvent.reminderDaysBefore?.toString() || "3");
        setReminderMins(editEvent.reminderMinutesBefore?.toString() || "30");
        setHasReminder(!!editEvent.reminderDaysBefore || !!editEvent.reminderMinutesBefore);
        setIsPaid(editEvent.isPaid);
      } else {
        setEventType("expense");
        setTitle("");
        setAmount("");
        setCategory("bill");
        setSelectedGroup("finance");
        setPaidBy("husband");
        setDate(toDateString(new Date()));
        setTime("09:00");
        setDueDate("");
        setIsRecurring(false);
        setRecurringInterval("monthly");
        setNotes("");
        setReminderDays("3");
        setReminderMins("30");
        setHasReminder(false);
        setIsPaid(false);
      }
      Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 60, friction: 12 }).start();
    } else {
      Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 240, useNativeDriver: true }).start();
    }
  }, [visible, editEvent]);

  const groupCategories = CATEGORY_GROUPS.find((g) => g.group === selectedGroup)?.categories || [];

  const handleGroupSelect = (group: string) => {
    Haptics.selectionAsync();
    setSelectedGroup(group);
    const firstCat = CATEGORY_GROUPS.find((g) => g.group === group)?.categories[0];
    if (firstCat) setCategory(firstCat);
  };

  const handleSave = () => {
    if (!title.trim()) { Alert.alert("Required", "Please enter a title"); return; }
    const parsedAmount = amount.trim() ? parseFloat(amount) : 0;
    if (amount.trim() && (isNaN(parsedAmount) || parsedAmount < 0)) {
      Alert.alert("Required", "Please enter a valid amount");
      return;
    }

    onSave({
      title: title.trim(),
      amount: parsedAmount,
      category,
      eventType,
      paidBy,
      date,
      time: eventType === "appointment" ? time : undefined,
      dueDate: eventType === "expense" && dueDate ? dueDate : undefined,
      isPaid,
      isRecurring,
      recurringInterval: isRecurring ? recurringInterval : undefined,
      notes: notes.trim() || undefined,
      reminderDaysBefore: hasReminder && eventType === "expense" && dueDate ? parseInt(reminderDays) : undefined,
      reminderMinutesBefore: hasReminder && eventType === "appointment" ? parseInt(reminderMins) : undefined,
    });
    onClose();
  };

  const paidByOptions: { value: PaidBy; label: string; color: string }[] = [
    { value: "husband", label: "Husband", color: colors.husband },
    { value: "wife", label: "Wife", color: colors.wife },
    { value: "joint", label: "Joint", color: colors.mutedForeground },
  ];

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} onPress={onClose} />
        <Animated.View style={[styles.sheet, { backgroundColor: colors.card, transform: [{ translateY: slideAnim }] }]}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
            <View style={[styles.handle, { backgroundColor: colors.border }]} />

            {/* Header */}
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <TouchableOpacity onPress={onClose}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
              <Text style={[styles.headerTitle, { color: colors.foreground }]}>
                {editEvent ? "Edit Entry" : "New Entry"}
              </Text>
              <TouchableOpacity
                onPress={handleSave}
                style={[styles.saveBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.saveBtnText, { color: colors.accentForeground }]}>Save</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={styles.form}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Type toggle */}
              <View style={[styles.typeToggle, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
                {(["expense", "appointment"] as EventType[]).map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => { Haptics.selectionAsync(); setEventType(t); }}
                    style={[
                      styles.typeBtn,
                      {
                        backgroundColor: eventType === t ? colors.accent : "transparent",
                        borderRadius: colors.radius - 3,
                      },
                    ]}
                  >
                    <Feather
                      name={t === "expense" ? "dollar-sign" : "calendar"}
                      size={13}
                      color={eventType === t ? colors.accentForeground : colors.mutedForeground}
                    />
                    <Text style={{
                      fontSize: 13,
                      fontWeight: "700",
                      letterSpacing: 0.3,
                      color: eventType === t ? colors.accentForeground : colors.mutedForeground,
                    }}>
                      {t === "expense" ? "Expense" : "Appointment"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Title */}
              <TextInput
                style={[styles.titleInput, { color: colors.foreground, borderBottomColor: colors.border }]}
                placeholder={eventType === "expense" ? "Title (e.g. Electric Bill)" : "Title (e.g. Dentist Checkup)"}
                placeholderTextColor={colors.mutedForeground}
                value={title}
                onChangeText={setTitle}
                returnKeyType="next"
              />

              {/* Amount (optional for appointments) */}
              {eventType === "expense" && (
                <View style={[styles.amountRow, { borderBottomColor: colors.border }]}>
                  <Text style={[styles.dollar, { color: colors.accent }]}>$</Text>
                  <TextInput
                    style={[styles.amountInput, { color: colors.foreground }]}
                    placeholder="0.00"
                    placeholderTextColor={colors.mutedForeground}
                    value={amount}
                    onChangeText={setAmount}
                    keyboardType="decimal-pad"
                    returnKeyType="done"
                  />
                </View>
              )}

              {/* Paid By */}
              <Label text="Paid By" colors={colors} />
              <View style={styles.optionRow}>
                {paidByOptions.map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => { Haptics.selectionAsync(); setPaidBy(opt.value); }}
                    style={[
                      styles.pillBtn,
                      {
                        flex: 1,
                        backgroundColor: paidBy === opt.value ? opt.color : colors.muted,
                        borderColor: paidBy === opt.value ? opt.color : colors.border,
                      },
                    ]}
                  >
                    <Text style={{
                      fontSize: 13,
                      fontWeight: "700",
                      letterSpacing: 0.2,
                      color: paidBy === opt.value ? "#fff" : colors.mutedForeground,
                    }}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Category Groups */}
              <Label text="Category" colors={colors} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.groupScroll}>
                {CATEGORY_GROUPS.map((g) => (
                  <TouchableOpacity
                    key={g.group}
                    onPress={() => handleGroupSelect(g.group)}
                    style={[
                      styles.groupTab,
                      {
                        backgroundColor: selectedGroup === g.group ? colors.accent : colors.muted,
                        borderColor: selectedGroup === g.group ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Feather
                      name={g.icon as any}
                      size={13}
                      color={selectedGroup === g.group ? colors.accentForeground : colors.mutedForeground}
                    />
                    <Text style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: selectedGroup === g.group ? colors.accentForeground : colors.mutedForeground,
                    }}>
                      {g.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.categoryGrid}>
                {groupCategories.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => { Haptics.selectionAsync(); setCategory(cat); }}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: category === cat ? colors.accent : colors.muted,
                        borderColor: category === cat ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Feather
                      name={getCategoryIcon(cat) as any}
                      size={12}
                      color={category === cat ? colors.accentForeground : colors.mutedForeground}
                    />
                    <Text style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: category === cat ? colors.accentForeground : colors.mutedForeground,
                    }}>
                      {getCategoryLabel(cat)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Date / Time */}
              <Label text="Date" colors={colors} />
              <View style={styles.dateRow}>
                <DateField label="Date" value={date} onChange={setDate} colors={colors} />
                {eventType === "appointment" ? (
                  <DateField label="Time (HH:MM)" value={time} onChange={setTime} colors={colors} placeholder="09:00" />
                ) : (
                  <DateField label="Due Date" value={dueDate} onChange={setDueDate} colors={colors} placeholder="Optional" />
                )}
              </View>

              {/* Options */}
              <Label text="Options" colors={colors} />
              <View style={[styles.optionCard, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
                <SwitchRow label="Recurring" value={isRecurring} onChange={setIsRecurring} colors={colors} />
                {isRecurring && (
                  <View style={styles.intervalRow}>
                    {(["weekly", "monthly", "yearly"] as const).map((interval) => (
                      <TouchableOpacity
                        key={interval}
                        onPress={() => setRecurringInterval(interval)}
                        style={[styles.intervalBtn, {
                          backgroundColor: recurringInterval === interval ? colors.accent : colors.secondary,
                        }]}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "700", color: recurringInterval === interval ? colors.accentForeground : colors.mutedForeground }}>
                          {interval.charAt(0).toUpperCase() + interval.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                {eventType === "expense" && (
                  <SwitchRow label="Mark as Paid" value={isPaid} onChange={setIsPaid} colors={colors} />
                )}
                <SwitchRow label="Set Reminder" value={hasReminder} onChange={setHasReminder} colors={colors} />
                {hasReminder && eventType === "expense" && (
                  <View style={styles.reminderRow}>
                    <Text style={[styles.reminderLabel, { color: colors.mutedForeground }]}>Days before due:</Text>
                    {["1", "2", "3", "5", "7"].map((d) => (
                      <TouchableOpacity
                        key={d}
                        onPress={() => setReminderDays(d)}
                        style={[styles.reminderDayBtn, { backgroundColor: reminderDays === d ? colors.accent : colors.secondary }]}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "700", color: reminderDays === d ? colors.accentForeground : colors.mutedForeground }}>{d}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                {hasReminder && eventType === "appointment" && (
                  <View style={styles.reminderRow}>
                    <Text style={[styles.reminderLabel, { color: colors.mutedForeground }]}>Minutes before:</Text>
                    {["15", "30", "45", "60", "120"].map((m) => (
                      <TouchableOpacity
                        key={m}
                        onPress={() => setReminderMins(m)}
                        style={[styles.reminderDayBtn, { backgroundColor: reminderMins === m ? colors.accent : colors.secondary }]}
                      >
                        <Text style={{ fontSize: 11, fontWeight: "700", color: reminderMins === m ? colors.accentForeground : colors.mutedForeground }}>{m}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Notes */}
              <Label text="Notes" colors={colors} />
              <TextInput
                style={[styles.notesInput, { color: colors.foreground, backgroundColor: colors.muted, borderRadius: colors.radius }]}
                placeholder="Optional notes..."
                placeholderTextColor={colors.mutedForeground}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />

              <View style={{ height: 40 }} />
            </ScrollView>
          </KeyboardAvoidingView>
        </Animated.View>
      </View>
    </Modal>
  );
}

function Label({ text, colors }: { text: string; colors: any }) {
  return (
    <Text style={{ fontSize: 10, fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase", color: colors.mutedForeground, marginTop: 18, marginBottom: 8 }}>
      {text}
    </Text>
  );
}

function SwitchRow({ label, value, onChange, colors }: { label: string; value: boolean; onChange: (v: boolean) => void; colors: any }) {
  return (
    <View style={styles.switchRow}>
      <Text style={{ fontSize: 14, fontWeight: "500", color: colors.foreground }}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ false: colors.border, true: colors.accent }} thumbColor="#fff" />
    </View>
  );
}

function DateField({ label, value, onChange, colors, placeholder }: { label: string; value: string; onChange: (v: string) => void; colors: any; placeholder?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 11, fontWeight: "600", color: colors.mutedForeground, marginBottom: 6 }}>{label}</Text>
      <TextInput
        style={[styles.dateInput, { color: colors.foreground, backgroundColor: colors.muted, borderRadius: 10 }]}
        placeholder={placeholder || "YYYY-MM-DD"}
        placeholderTextColor={colors.mutedForeground}
        value={value}
        onChangeText={onChange}
        keyboardType="numbers-and-punctuation"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: { height: SCREEN_HEIGHT * 0.93, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: "hidden" },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: "center", marginTop: 10 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1 },
  headerTitle: { fontSize: 16, fontWeight: "700", letterSpacing: 0.3 },
  saveBtn: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 24 },
  saveBtnText: { fontSize: 13, fontWeight: "800", letterSpacing: 0.5 },
  form: { padding: 20 },
  typeToggle: { flexDirection: "row", padding: 4, gap: 4, marginBottom: 4 },
  typeBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, gap: 6 },
  titleInput: { fontSize: 20, fontWeight: "700", paddingVertical: 12, borderBottomWidth: 1, letterSpacing: 0.2 },
  amountRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, marginBottom: 4 },
  dollar: { fontSize: 26, fontWeight: "800", marginRight: 4 },
  amountInput: { fontSize: 34, fontWeight: "800", flex: 1, letterSpacing: 0.5 },
  optionRow: { flexDirection: "row", gap: 8 },
  pillBtn: { paddingVertical: 10, borderRadius: 12, alignItems: "center", borderWidth: 1.5 },
  groupScroll: { marginBottom: 10 },
  groupTab: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, marginRight: 8 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catChip: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, borderWidth: 1, gap: 5 },
  dateRow: { flexDirection: "row", gap: 12 },
  dateInput: { padding: 11, fontSize: 14, fontWeight: "500" },
  optionCard: { padding: 4, marginBottom: 4 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 10 },
  intervalRow: { flexDirection: "row", gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  intervalBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: "center" },
  reminderRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingBottom: 10, flexWrap: "wrap" },
  reminderLabel: { fontSize: 12 },
  reminderDayBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  notesInput: { padding: 12, fontSize: 14, minHeight: 80 },
});
