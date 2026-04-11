import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";

const DAYS_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS_LONG = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

interface CalendarPickerProps {
  visible: boolean;
  value?: string;
  onSelect: (date: string) => void;
  onClose: () => void;
  minDate?: string;
  maxDate?: string;
  title?: string;
}

function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function CalendarPicker({
  visible,
  value,
  onSelect,
  onClose,
  minDate,
  maxDate,
  title = "Select Date",
}: CalendarPickerProps) {
  const colors = useColors();
  const today = toLocalDateString(new Date());

  const initDate = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : today;
  const [viewYear, setViewYear] = useState(() => parseInt(initDate.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => parseInt(initDate.slice(5, 7)) - 1);
  const [selected, setSelected] = useState(value || "");

  useEffect(() => {
    if (visible) {
      const base = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : today;
      setSelected(value || "");
      setViewYear(parseInt(base.slice(0, 4)));
      setViewMonth(parseInt(base.slice(5, 7)) - 1);
    }
  }, [visible]);

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const prevMonth = () => {
    Haptics.selectionAsync();
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    Haptics.selectionAsync();
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const prevYear = () => { Haptics.selectionAsync(); setViewYear(y => y - 1); };
  const nextYear = () => { Haptics.selectionAsync(); setViewYear(y => y + 1); };

  const cells: { dateStr: string; day: number; type: "prev" | "cur" | "next" }[] = [];

  for (let i = 0; i < firstDayOfMonth; i++) {
    const day = daysInPrevMonth - firstDayOfMonth + 1 + i;
    const m = viewMonth === 0 ? 12 : viewMonth;
    const y = viewMonth === 0 ? viewYear - 1 : viewYear;
    cells.push({ dateStr: `${y}-${String(m).padStart(2,"0")}-${String(day).padStart(2,"0")}`, day, type: "prev" });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    cells.push({ dateStr, day: d, type: "cur" });
  }
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) {
    const m = viewMonth === 11 ? 1 : viewMonth + 2;
    const y = viewMonth === 11 ? viewYear + 1 : viewYear;
    cells.push({ dateStr: `${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`, day: d, type: "next" });
  }

  const handleSelect = (dateStr: string) => {
    if (minDate && dateStr < minDate) return;
    if (maxDate && dateStr > maxDate) return;
    Haptics.selectionAsync();
    setSelected(dateStr);
    onSelect(dateStr);
    onClose();
  };

  const isDisabled = (dateStr: string) => {
    if (minDate && dateStr < minDate) return true;
    if (maxDate && dateStr > maxDate) return true;
    return false;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="pageSheet"
    >
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: colors.muted }]}>
              <Feather name="x" size={16} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          <View style={styles.navRow}>
            <TouchableOpacity onPress={prevYear} style={[styles.navBtn, { backgroundColor: colors.muted }]}>
              <Feather name="chevrons-left" size={16} color={colors.foreground} />
            </TouchableOpacity>
            <TouchableOpacity onPress={prevMonth} style={[styles.navBtn, { backgroundColor: colors.muted }]}>
              <Feather name="chevron-left" size={16} color={colors.foreground} />
            </TouchableOpacity>
            <Text style={[styles.monthLabel, { color: colors.foreground }]}>
              {MONTHS_LONG[viewMonth]} {viewYear}
            </Text>
            <TouchableOpacity onPress={nextMonth} style={[styles.navBtn, { backgroundColor: colors.muted }]}>
              <Feather name="chevron-right" size={16} color={colors.foreground} />
            </TouchableOpacity>
            <TouchableOpacity onPress={nextYear} style={[styles.navBtn, { backgroundColor: colors.muted }]}>
              <Feather name="chevrons-right" size={16} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          <View style={styles.dayHeaderRow}>
            {DAYS_SHORT.map((d) => (
              <Text key={d} style={[styles.dayHeader, { color: colors.mutedForeground }]}>{d}</Text>
            ))}
          </View>

          <View style={styles.grid}>
            {cells.map((cell, i) => {
              const isSelected = cell.dateStr === selected;
              const isToday = cell.dateStr === today;
              const disabled = isDisabled(cell.dateStr);
              const isOtherMonth = cell.type !== "cur";
              return (
                <TouchableOpacity
                  key={i}
                  onPress={() => !disabled && handleSelect(cell.dateStr)}
                  style={[
                    styles.cell,
                    isSelected && { backgroundColor: colors.accent },
                    isToday && !isSelected && { borderWidth: 1.5, borderColor: colors.accent },
                  ]}
                  activeOpacity={disabled ? 1 : 0.7}
                >
                  <Text
                    style={[
                      styles.cellText,
                      {
                        color: isSelected
                          ? colors.accentForeground
                          : disabled || isOtherMonth
                          ? colors.mutedForeground
                          : isToday
                          ? colors.accent
                          : colors.foreground,
                        fontWeight: isSelected || isToday ? "800" : "500",
                        opacity: isOtherMonth ? 0.4 : 1,
                      },
                    ]}
                  >
                    {cell.day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            onPress={() => handleSelect(today)}
            style={[styles.todayBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
          >
            <Feather name="clock" size={14} color={colors.accent} />
            <Text style={[styles.todayBtnText, { color: colors.accent }]}>Today</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
    gap: 14,
  },
  handle: { width: 38, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 4 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 17, fontWeight: "800", letterSpacing: -0.2 },
  closeBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  navRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  navBtn: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  monthLabel: { flex: 1, textAlign: "center", fontSize: 15, fontWeight: "800", letterSpacing: -0.2 },
  dayHeaderRow: { flexDirection: "row" },
  dayHeader: { flex: 1, textAlign: "center", fontSize: 11, fontWeight: "700", letterSpacing: 0.3 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: {
    width: "14.28%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 100,
    marginVertical: 2,
  },
  cellText: { fontSize: 14 },
  todayBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 4,
  },
  todayBtnText: { fontSize: 14, fontWeight: "700" },
});
