import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useProfile } from "@/context/ProfileContext";
import { useDateFormat } from "@/hooks/useDateFormat";
import { useColors } from "@/hooks/useColors";
import { FinanceEvent } from "@/types";
import {
  formatAmount,
  formatTime,
  getCategoryIcon,
  getCategoryGroup,
  getRecurringLabel,
  isOccurrencePaid,
  isBillCategory,
  getRecurringBalance,
} from "@/utils/helpers";
import { RecurringPayModal } from "./RecurringPayModal";

interface EventCardProps {
  event: FinanceEvent;
  /** Date string (YYYY-MM-DD) of the specific occurrence being shown (calendar context). */
  occurrenceDate?: string;
  onPress: () => void;
  onMarkPaid?: () => void;
  /** Called after scope is chosen for a recurring event. */
  onMarkOccurrencePaid?: (date: string, scope: "once" | "end", amount: number) => void;
  onDelete?: () => void;
  /** Called to end the series without deleting — keeps historical data. */
  onEndSeries?: () => void;
}

const ACTION_WIDTH = 80;
const SCREEN_W = Dimensions.get("window").width;

export function EventCard({
  event,
  occurrenceDate,
  onPress,
  onMarkPaid,
  onMarkOccurrencePaid,
  onDelete,
  onEndSeries,
}: EventCardProps) {
  const colors = useColors();
  const { profile } = useProfile();
  const { fd } = useDateFormat();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const isOpen = useRef(false);
  const [recurringPayVisible, setRecurringPayVisible] = useState(false);

  const snapClose = () => {
    isOpen.current = false;
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      tension: 80,
      friction: 12,
    }).start();
  };

  const snapOpen = () => {
    isOpen.current = true;
    Animated.spring(translateX, {
      toValue: -ACTION_WIDTH,
      useNativeDriver: true,
      tension: 80,
      friction: 12,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        (onDelete !== undefined || onEndSeries !== undefined) &&
        Math.abs(dx) > 8 &&
        Math.abs(dx) > Math.abs(dy),
      onPanResponderGrant: () => {
        translateX.setOffset(isOpen.current ? -ACTION_WIDTH : 0);
        translateX.setValue(0);
      },
      onPanResponderMove: (_, { dx }) => {
        const val = Math.min(0, Math.max(dx, -ACTION_WIDTH - 8));
        translateX.setValue(val);
      },
      onPanResponderRelease: (_, { dx, vx }) => {
        translateX.flattenOffset();
        if (isOpen.current) {
          if (dx > ACTION_WIDTH * 0.3 || vx > 0.3) snapClose();
          else snapOpen();
        } else {
          if (dx < -ACTION_WIDTH * 0.4 || vx < -0.3) snapOpen();
          else snapClose();
        }
      },
    })
  ).current;

  const handleCardPress = () => {
    if (isOpen.current) {
      snapClose();
      return;
    }
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.975, duration: 70, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 70, useNativeDriver: true }),
    ]).start(() => onPress());
  };

  const handleDelete = () => {
    snapClose();
    setTimeout(() => {
      if (event.isRecurring && !event.isEnded) {
        Alert.alert(
          "Recurring Event",
          `"${event.title}" repeats regularly. How would you like to remove it?`,
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "End Series (keep history)",
              onPress: () => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                onEndSeries?.();
              },
            },
            {
              text: "Delete Completely",
              style: "destructive",
              onPress: () => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                onDelete?.();
              },
            },
          ]
        );
      } else {
        Alert.alert("Remove Entry", `Remove "${event.title}"?`, [
          { text: "Cancel", style: "cancel" },
          {
            text: "Remove",
            style: "destructive",
            onPress: () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              onDelete?.();
            },
          },
        ]);
      }
    }, 150);
  };

  const handleMarkPaid = () => {
    if (event.isRecurring && !event.isEnded && onMarkOccurrencePaid) {
      setRecurringPayVisible(true);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onMarkPaid?.();
    }
  };

  // Determine paid state for this specific occurrence
  const checkDate = occurrenceDate || event.date.split("T")[0];
  const thisOccurrencePaid = event.isRecurring
    ? isOccurrencePaid(event, checkDate)
    : event.isPaid;

  const paidByColor =
    event.paidBy === "husband" ? colors.husband :
    event.paidBy === "wife" ? colors.wife :
    colors.mutedForeground;
  const paidByLabel =
    event.paidBy === "husband" ? profile.partner1Name :
    event.paidBy === "wife" ? profile.partner2Name : "Joint";

  const group = getCategoryGroup(event.category);
  const groupColor =
    group === "kids" ? (colors as any).categoryKids :
    group === "self" ? (colors as any).categorySelf :
    group === "dog" ? (colors as any).categoryDog :
    colors.primary;

  const isAppointment = event.eventType === "appointment";

  // Semantic accent color: appointments=blue, bills=red, other=customColor or gold
  const accentColor = isAppointment
    ? (colors as any).appointmentColor
    : isBillCategory(event.category)
    ? (colors as any).billColor
    : event.customColor || colors.accent;

  // Balance for recurring bills
  const balanceInfo = event.isRecurring && !isAppointment && event.amount > 0
    ? getRecurringBalance(event, checkDate)
    : null;
  const isOverdue =
    !thisOccurrencePaid && !isAppointment && event.dueDate && new Date(event.dueDate) < new Date();
  const recurringLabel = getRecurringLabel(event);
  const canSwipe = onDelete !== undefined || onEndSeries !== undefined;

  return (
    <>
      <View style={[styles.outer, { marginHorizontal: 16, marginVertical: 4 }]}>
        <Animated.View
          style={[styles.row, { transform: [{ translateX }] }]}
          {...panResponder.panHandlers}
        >
          {/* ── Card ── */}
          <Animated.View style={[styles.cardWrap, { transform: [{ scale: scaleAnim }] }]}>
            <TouchableOpacity
              onPress={handleCardPress}
              activeOpacity={1}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View
                style={[
                  styles.accentStrip,
                  { backgroundColor: accentColor },
                ]}
              />

              <View style={[styles.iconCircle, { backgroundColor: groupColor + "18" }]}>
                <Feather name={getCategoryIcon(event.category) as any} size={17} color={groupColor} />
              </View>

              <View style={styles.content}>
                <Text
                  style={[
                    styles.title,
                    {
                      color: colors.foreground,
                      opacity: thisOccurrencePaid ? 0.45 : 1,
                      textDecorationLine:
                        thisOccurrencePaid && !isAppointment ? "line-through" : "none",
                    },
                  ]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {event.title}
                </Text>

                <View style={styles.meta}>
                  <View
                    style={[
                      styles.paidByPill,
                      { backgroundColor: paidByColor + "18", borderColor: paidByColor + "40" },
                    ]}
                  >
                    <View style={[styles.paidByDot, { backgroundColor: paidByColor }]} />
                    <Text
                      style={[styles.paidByText, { color: paidByColor }]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {paidByLabel}
                    </Text>
                  </View>

                  <Text
                    style={[styles.metaText, { color: colors.mutedForeground }]}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {isAppointment && event.time
                      ? `${fd(occurrenceDate || event.date)} · ${formatTime(event.time)}`
                      : event.dueDate
                      ? `Due ${fd(event.dueDate)}`
                      : fd(occurrenceDate || event.date)}
                  </Text>

                  {event.requestedBy ? (
                    <View
                      style={[
                        styles.reqPill,
                        { backgroundColor: colors.muted, borderColor: colors.border },
                      ]}
                    >
                      <Feather name="user-check" size={9} color={colors.mutedForeground} />
                      <Text
                        style={[styles.reqText, { color: colors.mutedForeground }]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {event.requestedBy}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.badgeRow}>
                  {event.isRecurring && recurringLabel && (
                    <View style={styles.recurringRow}>
                      <Feather name="repeat" size={10} color={event.isEnded ? colors.mutedForeground : colors.accent} />
                      <Text style={[styles.recurringText, { color: event.isEnded ? colors.mutedForeground : colors.accent }]}>
                        {event.isEnded ? "Ended" : recurringLabel}
                      </Text>
                    </View>
                  )}
                  {thisOccurrencePaid && event.isRecurring && (
                    <View style={[styles.paidOccurrencePill, { backgroundColor: colors.success + "18", borderColor: colors.success + "40" }]}>
                      <Feather name="check" size={9} color={colors.success} />
                      <Text style={[styles.paidOccurrenceText, { color: colors.success }]}>Paid</Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={styles.right}>
                {isAppointment ? (
                  <View
                    style={[
                      styles.apptBadge,
                      { backgroundColor: (colors as any).appointmentColor + "18", borderColor: (colors as any).appointmentColor + "40" },
                    ]}
                  >
                    <Feather name="clock" size={10} color={(colors as any).appointmentColor} />
                    <Text style={[styles.apptText, { color: (colors as any).appointmentColor }]}>Appt</Text>
                  </View>
                ) : (
                  <View style={{ alignItems: "flex-end" }}>
                    <Text
                      style={[
                        styles.amount,
                        {
                          color: isOverdue ? colors.destructive : colors.foreground,
                          opacity: thisOccurrencePaid ? 0.45 : 1,
                        },
                      ]}
                    >
                      {formatAmount(event.amount)}
                    </Text>
                    {balanceInfo && balanceInfo.currentPaid > 0 && !thisOccurrencePaid && (
                      <Text style={[styles.balanceLabel, { color: colors.success }]}>
                        ${balanceInfo.currentPaid.toFixed(0)} paid
                      </Text>
                    )}
                  </View>
                )}

                {!thisOccurrencePaid && (onMarkPaid || onMarkOccurrencePaid) && !isAppointment && (
                  <TouchableOpacity
                    onPress={handleMarkPaid}
                    style={[styles.checkBtn, { borderColor: colors.gold }]}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Feather name={event.isRecurring ? "repeat" : "check"} size={12} color={colors.gold} />
                  </TouchableOpacity>
                )}

                {thisOccurrencePaid && !isAppointment && !event.isRecurring && (
                  <View style={[styles.paidDot, { backgroundColor: colors.success }]} />
                )}

                {isAppointment && event.reminderMinutesBefore && !thisOccurrencePaid && (
                  <Feather name="bell" size={12} color={colors.mutedForeground} />
                )}
              </View>
            </TouchableOpacity>
          </Animated.View>

          {/* ── Delete button ── */}
          {canSwipe && (
            <TouchableOpacity
              style={[styles.deleteBtn, { backgroundColor: colors.destructive }]}
              onPress={handleDelete}
              activeOpacity={0.85}
            >
              <Feather name="trash-2" size={18} color="#fff" />
              <Text style={styles.deleteBtnText}>
                {event.isRecurring && !event.isEnded ? "Remove" : "Delete"}
              </Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      </View>

      {/* Recurring pay modal — rendered outside the card's overflow-hidden container */}
      <RecurringPayModal
        event={event}
        occurrenceDate={checkDate}
        visible={recurringPayVisible}
        onClose={() => setRecurringPayVisible(false)}
        onConfirm={(date, scope, amount) => onMarkOccurrencePaid?.(date, scope, amount)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  outer: { overflow: "hidden", borderRadius: 16 },
  row: { flexDirection: "row", width: SCREEN_W + ACTION_WIDTH },
  cardWrap: { width: SCREEN_W - 32 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    paddingVertical: 13,
    paddingRight: 14,
    gap: 12,
  },
  accentStrip: { width: 3, alignSelf: "stretch" },
  iconCircle: { width: 38, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  content: { flex: 1, minWidth: 0, gap: 3 },
  title: { fontSize: 14, fontWeight: "600", letterSpacing: 0.1 },
  meta: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  paidByPill: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 7, paddingVertical: 2,
    borderRadius: 20, borderWidth: 1, gap: 4,
    maxWidth: 110, overflow: "hidden",
    flexShrink: 1,
  },
  paidByDot: { width: 5, height: 5, borderRadius: 2.5, flexShrink: 0 },
  paidByText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.3, flexShrink: 1 },
  metaText: { fontSize: 11, fontWeight: "500", flexShrink: 1 },
  reqPill: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: 10, borderWidth: 1, gap: 3,
    maxWidth: 100, overflow: "hidden",
    flexShrink: 1,
  },
  reqText: { fontSize: 9, fontWeight: "700", letterSpacing: 0.2, flexShrink: 1 },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  recurringRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  recurringText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.2 },
  paidOccurrencePill: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: 10, borderWidth: 1, gap: 3,
  },
  paidOccurrenceText: { fontSize: 9, fontWeight: "700" },
  right: { alignItems: "flex-end", gap: 6, minWidth: 54 },
  amount: { fontSize: 14, fontWeight: "700", letterSpacing: 0.3 },
  balanceLabel: { fontSize: 9, fontWeight: "700", letterSpacing: 0.3, marginTop: 1 },
  checkBtn: {
    width: 26, height: 26, borderRadius: 13,
    borderWidth: 1.5, alignItems: "center", justifyContent: "center",
  },
  paidDot: { width: 7, height: 7, borderRadius: 3.5 },
  apptBadge: {
    flexDirection: "row", alignItems: "center",
    gap: 3, paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 20, borderWidth: 1,
  },
  apptText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.3 },
  deleteBtn: {
    width: ACTION_WIDTH, alignItems: "center",
    justifyContent: "center", gap: 4, borderRadius: 16,
  },
  deleteBtnText: { color: "#fff", fontSize: 11, fontWeight: "700" },
});
