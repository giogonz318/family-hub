import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { FinanceEvent } from "@/types";
import {
  formatAmount,
  formatDate,
  formatTime,
  getCategoryIcon,
  getCategoryLabel,
  getCategoryGroup,
} from "@/utils/helpers";

interface EventCardProps {
  event: FinanceEvent;
  onPress: () => void;
  onMarkPaid?: () => void;
}

export function EventCard({ event, onPress, onMarkPaid }: EventCardProps) {
  const colors = useColors();
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.975, duration: 70, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 70, useNativeDriver: true }),
    ]).start(() => onPress());
  };

  const paidByColor =
    event.paidBy === "husband" ? colors.husband :
    event.paidBy === "wife" ? colors.wife :
    colors.mutedForeground;

  const paidByLabel =
    event.paidBy === "husband" ? "Husband" :
    event.paidBy === "wife" ? "Wife" : "Joint";

  const group = getCategoryGroup(event.category);
  const groupColor =
    group === "kids" ? (colors as any).categoryKids :
    group === "self" ? (colors as any).categorySelf :
    group === "dog" ? (colors as any).categoryDog :
    colors.primary;

  const isAppointment = event.eventType === "appointment";
  const isOverdue = !event.isPaid && !isAppointment && event.dueDate && new Date(event.dueDate) < new Date();

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={1}
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        {/* Left accent strip */}
        <View style={[styles.accentStrip, { backgroundColor: isAppointment ? groupColor : paidByColor }]} />

        <View style={[styles.iconCircle, { backgroundColor: groupColor + "18" }]}>
          <Feather
            name={getCategoryIcon(event.category) as any}
            size={17}
            color={groupColor}
          />
        </View>

        <View style={styles.content}>
          <Text
            style={[
              styles.title,
              {
                color: colors.foreground,
                opacity: event.isPaid ? 0.45 : 1,
                textDecorationLine: event.isPaid && !isAppointment ? "line-through" : "none",
              },
            ]}
            numberOfLines={1}
          >
            {event.title}
          </Text>

          <View style={styles.meta}>
            <View style={[styles.paidByPill, { backgroundColor: paidByColor + "18", borderColor: paidByColor + "40" }]}>
              <View style={[styles.paidByDot, { backgroundColor: paidByColor }]} />
              <Text style={[styles.paidByText, { color: paidByColor }]}>{paidByLabel}</Text>
            </View>

            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {isAppointment && event.time
                ? `${formatDate(event.date)} · ${formatTime(event.time)}`
                : event.dueDate
                ? `Due ${formatDate(event.dueDate)}`
                : formatDate(event.date)}
            </Text>

            {event.isRecurring && (
              <Feather name="repeat" size={11} color={colors.mutedForeground} />
            )}
          </View>
        </View>

        <View style={styles.right}>
          {isAppointment ? (
            <View style={[styles.apptBadge, { backgroundColor: groupColor + "18", borderColor: groupColor + "40" }]}>
              <Feather name="clock" size={10} color={groupColor} />
              <Text style={[styles.apptText, { color: groupColor }]}>Appt</Text>
            </View>
          ) : (
            <Text
              style={[
                styles.amount,
                {
                  color: isOverdue ? colors.destructive : colors.foreground,
                  opacity: event.isPaid ? 0.45 : 1,
                },
              ]}
            >
              {formatAmount(event.amount)}
            </Text>
          )}

          {!event.isPaid && onMarkPaid && !isAppointment && (
            <TouchableOpacity
              onPress={(e) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onMarkPaid();
              }}
              style={[styles.checkBtn, { borderColor: colors.gold }]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather name="check" size={13} color={colors.gold} />
            </TouchableOpacity>
          )}

          {event.isPaid && !isAppointment && (
            <View style={[styles.paidDot, { backgroundColor: colors.success }]} />
          )}

          {isAppointment && event.reminderMinutesBefore && !event.isPaid && (
            <Feather name="bell" size={12} color={colors.mutedForeground} />
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    paddingVertical: 13,
    paddingRight: 14,
    gap: 12,
  },
  accentStrip: {
    width: 3,
    alignSelf: "stretch",
    borderRadius: 0,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: 5,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.1,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  paidByPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 20,
    borderWidth: 1,
    gap: 4,
  },
  paidByDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  paidByText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  metaText: {
    fontSize: 11,
    fontWeight: "500",
  },
  right: {
    alignItems: "flex-end",
    gap: 6,
    minWidth: 54,
  },
  amount: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  checkBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  paidDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  apptBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    borderWidth: 1,
  },
  apptText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
});
