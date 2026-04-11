import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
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

import { useProfile } from "@/context/ProfileContext";
import { useColors } from "@/hooks/useColors";
import { useDateFormat } from "@/hooks/useDateFormat";
import { EventCategory, EventType, FinanceEvent, PaidBy } from "@/types";
import {
  ALL_CATEGORIES,
  CATEGORY_GROUPS,
  getCategoryIcon,
  getCategoryLabel,
  getCategoryGroup,
  isBillCategory,
  toDateString,
} from "@/utils/helpers";
import { CalendarPicker } from "@/components/CalendarPicker";

const COLOR_SWATCHES = [
  "#c8a96e", // gold
  "#2e5fa3", // blue
  "#9b4a5e", // rose
  "#4a7a5e", // teal
  "#7a4a9b", // purple
  "#c94040", // red
  "#d97706", // amber
  "#0891b2", // cyan
  "#65a30d", // lime
  "#be185d", // pink
  "#6b7280", // slate
  "#1e293b", // navy
];

interface AddEventModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (event: Omit<FinanceEvent, "id" | "createdAt">) => void;
  editEvent?: FinanceEvent;
}

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export function AddEventModal({ visible, onClose, onSave, editEvent }: AddEventModalProps) {
  const colors = useColors();
  const { profile } = useProfile();
  const { fdf } = useDateFormat();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  const [pickerField, setPickerField] = useState<"date" | "dueDate" | null>(null);

  const [eventType, setEventType] = useState<EventType>("expense");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<EventCategory>("bill");
  const [selectedGroup, setSelectedGroup] = useState("finance");
  const [paidBy, setPaidBy] = useState<PaidBy>("husband");
  const [splitPercent, setSplitPercent] = useState(50); // partner1's % of responsibility
  const [date, setDate] = useState(toDateString(new Date()));
  const [time, setTime] = useState("09:00");
  const [dueDate, setDueDate] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState<"weekly" | "biweekly" | "monthly" | "yearly">("monthly");
  const [notes, setNotes] = useState("");
  const [reminderDays, setReminderDays] = useState("3");
  const [reminderMins, setReminderMins] = useState("30");
  const [hasReminder, setHasReminder] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [customSplit, setCustomSplit] = useState("");
  const [requestedByType, setRequestedByType] = useState<"none" | "partner1" | "partner2" | "custom">("none");
  const [requestedByCustom, setRequestedByCustom] = useState("");
  const [customColor, setCustomColor] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (visible) {
      if (editEvent) {
        setEventType(editEvent.eventType);
        setTitle(editEvent.title);
        setAmount(editEvent.amount > 0 ? editEvent.amount.toString() : "");
        setCategory(editEvent.category);
        setSelectedGroup(getCategoryGroup(editEvent.category));
        setPaidBy(editEvent.paidBy);
        const sp = editEvent.splitPercent ?? defaultSplit(editEvent.paidBy);
        setSplitPercent(sp);
        setCustomSplit(sp.toString());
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
        if (!editEvent.requestedBy) {
          setRequestedByType("none"); setRequestedByCustom("");
        } else if (editEvent.requestedBy === profile.partner1Name) {
          setRequestedByType("partner1"); setRequestedByCustom("");
        } else if (editEvent.requestedBy === profile.partner2Name) {
          setRequestedByType("partner2"); setRequestedByCustom("");
        } else {
          setRequestedByType("custom"); setRequestedByCustom(editEvent.requestedBy);
        }
        setCustomColor(editEvent.customColor);
      } else {
        setEventType("expense");
        setTitle("");
        setAmount("");
        setCategory("bill");
        setSelectedGroup("finance");
        setPaidBy("husband");
        setSplitPercent(50);
        setCustomSplit("50");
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
        setRequestedByType("none");
        setRequestedByCustom("");
        setCustomColor(undefined);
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

  const defaultSplit = (pb: PaidBy) => pb === "husband" ? 100 : pb === "wife" ? 0 : 50;

  const handlePaidByChange = (pb: PaidBy) => {
    Haptics.selectionAsync();
    setPaidBy(pb);
    const ds = defaultSplit(pb);
    setSplitPercent(ds);
    setCustomSplit(ds.toString());
  };

  const applyPreset = (p: number) => {
    Haptics.selectionAsync();
    setSplitPercent(p);
    setCustomSplit(p.toString());
  };

  const handleCustomSplitChange = (val: string) => {
    setCustomSplit(val);
    const num = parseInt(val);
    if (!isNaN(num) && num >= 0 && num <= 100) {
      setSplitPercent(num);
    }
  };

  const handleSave = () => {
    if (!title.trim()) { Alert.alert("Required", "Please enter a title"); return; }
    const parsedAmount = amount.trim() ? parseFloat(amount) : 0;
    if (amount.trim() && (isNaN(parsedAmount) || parsedAmount < 0)) {
      Alert.alert("Required", "Please enter a valid amount");
      return;
    }

    const requestedBy =
      requestedByType === "none" ? undefined :
      requestedByType === "partner1" ? profile.partner1Name :
      requestedByType === "partner2" ? profile.partner2Name :
      requestedByCustom.trim() || undefined;

    const showColorPicker = eventType !== "appointment" && !isBillCategory(category);
    onSave({
      title: title.trim(),
      amount: parsedAmount,
      category,
      eventType,
      paidBy,
      splitPercent,
      requestedBy,
      date,
      time: eventType === "appointment" ? time : undefined,
      dueDate: eventType === "expense" && dueDate ? dueDate : undefined,
      isPaid,
      isRecurring,
      recurringInterval: isRecurring ? recurringInterval : undefined,
      notes: notes.trim() || undefined,
      reminderDaysBefore: hasReminder && eventType === "expense" && dueDate ? parseInt(reminderDays) : undefined,
      reminderMinutesBefore: hasReminder && eventType === "appointment" ? parseInt(reminderMins) : undefined,
      customColor: showColorPicker ? customColor : undefined,
    });
    onClose();
  };

  const paidByOptions: { value: PaidBy; label: string; color: string }[] = [
    { value: "husband", label: profile.partner1Name, color: colors.husband },
    { value: "wife", label: profile.partner2Name, color: colors.wife },
    { value: "joint", label: "Joint", color: colors.mutedForeground },
  ];

  const router = useRouter();

  const handleGoHome = () => {
    onClose();
    router.replace("/(tabs)/");
  };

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
                    onPress={() => handlePaidByChange(opt.value)}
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

              {/* Requested By */}
              <Label text="Requested By" colors={colors} />
              <View style={styles.optionRow}>
                {(["none", "partner1", "partner2", "custom"] as const).map((type) => {
                  const label = type === "none" ? "—" : type === "partner1" ? profile.partner1Name : type === "partner2" ? profile.partner2Name : "Other";
                  const isActive = requestedByType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      onPress={() => { Haptics.selectionAsync(); setRequestedByType(type); }}
                      style={[styles.pillBtn, { flex: 1, backgroundColor: isActive ? colors.accent : colors.muted, borderColor: isActive ? colors.accent : colors.border }]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: isActive ? colors.accentForeground : colors.mutedForeground }}>
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {requestedByType === "custom" && (
                <TextInput
                  style={[styles.titleInput, { color: colors.foreground, borderBottomColor: colors.border, fontSize: 15, paddingVertical: 10 }]}
                  placeholder="Enter name..."
                  placeholderTextColor={colors.mutedForeground}
                  value={requestedByCustom}
                  onChangeText={setRequestedByCustom}
                  returnKeyType="done"
                />
              )}

              {/* Split % — only for expenses */}
              {eventType === "expense" && (
                <>
                  <Label text="Who Owes What %" colors={colors} />
                  <View style={[styles.splitCard, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
                    {/* Visual bar */}
                    <View style={styles.splitBarWrap}>
                      <View style={{ flex: splitPercent, backgroundColor: colors.husband, borderRadius: 6, minWidth: splitPercent > 0 ? 4 : 0 }} />
                      <View style={{ flex: 100 - splitPercent, backgroundColor: colors.wife, borderRadius: 6, minWidth: 100 - splitPercent > 0 ? 4 : 0 }} />
                    </View>
                    {/* Labels */}
                    <View style={styles.splitLabels}>
                      <View style={{ alignItems: "flex-start" }}>
                        <Text style={[styles.splitName, { color: colors.husband }]}>{profile.partner1Name}</Text>
                        <Text style={[styles.splitPct, { color: colors.husband }]}>{splitPercent}%</Text>
                        {amount ? <Text style={[styles.splitAmt, { color: colors.husband }]}>${(parseFloat(amount || "0") * splitPercent / 100).toFixed(2)}</Text> : null}
                      </View>
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={[styles.splitName, { color: colors.wife }]}>{profile.partner2Name}</Text>
                        <Text style={[styles.splitPct, { color: colors.wife }]}>{100 - splitPercent}%</Text>
                        {amount ? <Text style={[styles.splitAmt, { color: colors.wife }]}>${(parseFloat(amount || "0") * (100 - splitPercent) / 100).toFixed(2)}</Text> : null}
                      </View>
                    </View>
                    {/* Presets */}
                    <View style={styles.splitPresets}>
                      {[[50, "50/50"], [100, "100/0"], [0, "0/100"], [70, "70/30"], [60, "40/60"]].map(([val, lbl]) => (
                        <TouchableOpacity
                          key={val}
                          onPress={() => applyPreset(val as number)}
                          style={[styles.presetBtn, {
                            backgroundColor: splitPercent === val ? colors.accent : colors.secondary,
                            borderColor: splitPercent === val ? colors.accent : colors.border,
                          }]}
                        >
                          <Text style={{ fontSize: 11, fontWeight: "700", color: splitPercent === val ? colors.accentForeground : colors.mutedForeground }}>
                            {lbl}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    {/* Custom input */}
                    <View style={styles.splitCustomRow}>
                      <Text style={[styles.splitCustomLabel, { color: colors.mutedForeground }]}>{profile.partner1Name} owes:</Text>
                      <TextInput
                        style={[styles.splitCustomInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }]}
                        value={customSplit}
                        onChangeText={handleCustomSplitChange}
                        keyboardType="number-pad"
                        maxLength={3}
                      />
                      <Text style={[styles.splitCustomLabel, { color: colors.mutedForeground }]}>%</Text>
                    </View>
                  </View>
                </>
              )}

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

              {/* Color picker — only for non-appointment, non-bill events */}
              {eventType !== "appointment" && !isBillCategory(category) && (
                <>
                  <Label text="Event Color" colors={colors} />
                  <View style={styles.colorRow}>
                    {/* "Auto" / none option */}
                    <TouchableOpacity
                      onPress={() => { Haptics.selectionAsync(); setCustomColor(undefined); }}
                      style={[
                        styles.colorSwatch,
                        styles.colorSwatchAuto,
                        {
                          borderColor: customColor == null ? colors.accent : colors.border,
                          borderWidth: customColor == null ? 2.5 : 1,
                          backgroundColor: colors.muted,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 8, fontWeight: "800", color: customColor == null ? colors.accent : colors.mutedForeground }}>AUTO</Text>
                    </TouchableOpacity>
                    {COLOR_SWATCHES.map((hex) => (
                      <TouchableOpacity
                        key={hex}
                        onPress={() => { Haptics.selectionAsync(); setCustomColor(hex); }}
                        style={[
                          styles.colorSwatch,
                          {
                            backgroundColor: hex,
                            borderColor: customColor === hex ? "#fff" : "transparent",
                            borderWidth: customColor === hex ? 2.5 : 0,
                            transform: [{ scale: customColor === hex ? 1.15 : 1 }],
                          },
                        ]}
                      />
                    ))}
                  </View>
                  {customColor && (
                    <View style={[styles.colorPreviewRow, { backgroundColor: customColor + "18", borderColor: customColor + "40" }]}>
                      <View style={[styles.colorPreviewDot, { backgroundColor: customColor }]} />
                      <Text style={[styles.colorPreviewText, { color: customColor }]}>Card accent will use this color</Text>
                    </View>
                  )}
                </>
              )}

              {/* Date / Time */}
              <Label text="Date" colors={colors} />
              <View style={styles.dateRow}>
                <DatePickerBtn
                  label="Date"
                  value={date}
                  onPress={() => setPickerField("date")}
                  colors={colors}
                  fdf={fdf}
                />
                {eventType === "appointment" ? (
                  <TimeField label="Time" value={time} onChange={setTime} colors={colors} />
                ) : (
                  <DatePickerBtn
                    label="Due Date"
                    value={dueDate}
                    onPress={() => setPickerField("dueDate")}
                    colors={colors}
                    fdf={fdf}
                    placeholder="Optional"
                    clearable
                    onClear={() => setDueDate("")}
                  />
                )}
              </View>

              {/* Options */}
              <Label text="Options" colors={colors} />
              <View style={[styles.optionCard, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
                <SwitchRow label="Recurring" value={isRecurring} onChange={setIsRecurring} colors={colors} />
                {isRecurring && (
                  <View style={styles.intervalRow}>
                    {(["weekly", "biweekly", "monthly", "yearly"] as const).map((interval) => (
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

              {/* Bottom nav */}
              <View style={[styles.bottomNav, { borderTopColor: colors.border }]}>
                <TouchableOpacity
                  onPress={onClose}
                  style={[styles.bottomNavBtn, { backgroundColor: colors.muted }]}
                >
                  <Feather name="arrow-left" size={16} color={colors.foreground} />
                  <Text style={[styles.bottomNavText, { color: colors.foreground }]}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSave}
                  style={[styles.bottomNavBtn, { backgroundColor: colors.accent, flex: 1.6 }]}
                >
                  <Feather name="check" size={16} color={colors.accentForeground} />
                  <Text style={[styles.bottomNavText, { color: colors.accentForeground }]}>Save Entry</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleGoHome}
                  style={[styles.bottomNavBtn, { backgroundColor: colors.muted }]}
                >
                  <Feather name="home" size={16} color={colors.foreground} />
                  <Text style={[styles.bottomNavText, { color: colors.foreground }]}>Home</Text>
                </TouchableOpacity>
              </View>
              <View style={{ height: 12 }} />
            </ScrollView>
          </KeyboardAvoidingView>
        </Animated.View>
      </View>

      <CalendarPicker
        visible={pickerField === "date"}
        value={date}
        onSelect={(d) => setDate(d)}
        onClose={() => setPickerField(null)}
        title="Select Date"
      />
      <CalendarPicker
        visible={pickerField === "dueDate"}
        value={dueDate || undefined}
        onSelect={(d) => setDueDate(d)}
        onClose={() => setPickerField(null)}
        title="Select Due Date"
      />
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

function DatePickerBtn({ label, value, onPress, colors, fdf, placeholder, clearable, onClear }: {
  label: string; value: string; onPress: () => void; colors: any; fdf: (d: string) => string;
  placeholder?: string; clearable?: boolean; onClear?: () => void;
}) {
  const hasValue = value && /^\d{4}-\d{2}-\d{2}$/.test(value);
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 11, fontWeight: "600", color: colors.mutedForeground, marginBottom: 6 }}>{label}</Text>
      <TouchableOpacity
        onPress={onPress}
        style={[styles.datePickerBtn, { backgroundColor: colors.muted, borderColor: hasValue ? colors.accent + "60" : colors.border }]}
        activeOpacity={0.7}
      >
        <Feather name="calendar" size={14} color={hasValue ? colors.accent : colors.mutedForeground} />
        <Text style={{ flex: 1, fontSize: 13, fontWeight: hasValue ? "700" : "500", color: hasValue ? colors.foreground : colors.mutedForeground }} numberOfLines={1}>
          {hasValue ? fdf(value) : (placeholder || "Tap to select")}
        </Text>
        {clearable && hasValue && onClear ? (
          <TouchableOpacity onPress={onClear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Feather name="x-circle" size={14} color={colors.mutedForeground} />
          </TouchableOpacity>
        ) : (
          <Feather name="chevron-right" size={14} color={colors.mutedForeground} />
        )}
      </TouchableOpacity>
    </View>
  );
}

function TimeField({ label, value, onChange, colors }: { label: string; value: string; onChange: (v: string) => void; colors: any }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 11, fontWeight: "600", color: colors.mutedForeground, marginBottom: 6 }}>{label}</Text>
      <TextInput
        style={[styles.datePickerBtn, { color: colors.foreground, backgroundColor: colors.muted, borderColor: colors.border, fontSize: 13, fontWeight: "700" }]}
        placeholder="09:00"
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
  datePickerBtn: { flexDirection: "row", alignItems: "center", gap: 8, padding: 11, borderRadius: 10, borderWidth: 1 },
  optionCard: { padding: 4, marginBottom: 4 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 10 },
  intervalRow: { flexDirection: "row", gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  intervalBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: "center" },
  reminderRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingBottom: 10, flexWrap: "wrap" },
  reminderLabel: { fontSize: 12 },
  reminderDayBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  notesInput: { padding: 12, fontSize: 14, minHeight: 80 },
  splitCard: { padding: 14, gap: 12, marginBottom: 4 },
  splitBarWrap: { flexDirection: "row", height: 10, borderRadius: 6, overflow: "hidden", gap: 2 },
  splitLabels: { flexDirection: "row", justifyContent: "space-between" },
  splitName: { fontSize: 11, fontWeight: "800", letterSpacing: 0.5 },
  splitPct: { fontSize: 22, fontWeight: "900", letterSpacing: -0.5 },
  splitAmt: { fontSize: 12, fontWeight: "600" },
  splitPresets: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  presetBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  splitCustomRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  splitCustomLabel: { fontSize: 12, fontWeight: "600" },
  splitCustomInput: { width: 58, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, fontSize: 16, fontWeight: "700", textAlign: "center" },
  colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  colorSwatch: { width: 30, height: 30, borderRadius: 15 },
  colorSwatchAuto: { alignItems: "center", justifyContent: "center" },
  colorPreviewRow: {
    flexDirection: "row", alignItems: "center", gap: 7,
    paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, borderWidth: 1, marginTop: 4,
  },
  colorPreviewDot: { width: 9, height: 9, borderRadius: 4.5 },
  colorPreviewText: { fontSize: 11, fontWeight: "700" },
  bottomNav: { flexDirection: "row", gap: 10, marginTop: 28, marginHorizontal: 4, paddingTop: 18, borderTopWidth: 1 },
  bottomNavBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 14, borderRadius: 14 },
  bottomNavText: { fontSize: 13, fontWeight: "700", letterSpacing: 0.3 },
});
