import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";
import { useDateFormat } from "@/hooks/useDateFormat";
import { FinanceEvent } from "@/types";
import { getRecurringBalance, toDateString } from "@/utils/helpers";

interface Props {
  event: FinanceEvent | null;
  occurrenceDate?: string;
  visible: boolean;
  onClose: () => void;
  onConfirm: (date: string, scope: "once" | "end", amount: number) => void;
}

export function RecurringPayModal({ event, occurrenceDate, visible, onClose, onConfirm }: Props) {
  const colors = useColors();
  const { fdf } = useDateFormat();

  const defaultDate = occurrenceDate || toDateString(new Date());
  const [scope, setScope] = useState<"once" | "end">("once");
  const [payAmount, setPayAmount] = useState("");

  const balanceInfo = event
    ? getRecurringBalance(event, defaultDate)
    : { carryover: 0, currentPaid: 0, totalDue: 0, balance: 0 };

  const noAmountEvent = !event || event.amount <= 0;

  useEffect(() => {
    if (visible && event) {
      setScope("once");
      if (!noAmountEvent) {
        setPayAmount(balanceInfo.balance > 0 ? balanceInfo.balance.toFixed(2) : event.amount.toFixed(2));
      }
    }
  }, [visible, event]);

  if (!event) return null;

  const parsedAmount = parseFloat(payAmount) || 0;
  const isPartial = !noAmountEvent && parsedAmount > 0 && parsedAmount < event.amount;
  const isOverpay = !noAmountEvent && parsedAmount > event.amount;

  const handleConfirm = () => {
    const amount = noAmountEvent ? 1 : parsedAmount;
    if (!noAmountEvent && parsedAmount <= 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onConfirm(defaultDate, scope, amount);
    onClose();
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
            <View style={[styles.headerIcon, { backgroundColor: colors.gold + "20" }]}>
              <Feather name="repeat" size={18} color={colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, { color: colors.foreground }]}>Record Payment</Text>
              <Text style={[styles.headerSub, { color: colors.mutedForeground }]} numberOfLines={1}>
                {event.title}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.muted }]}
            >
              <Feather name="x" size={16} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Date info */}
            <View style={[styles.dateCard, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Feather name="calendar" size={15} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>Occurrence date</Text>
                <Text style={[styles.dateValue, { color: colors.foreground }]}>{fdf(defaultDate)}</Text>
              </View>
              <View style={[styles.recurringBadge, { backgroundColor: colors.accent + "18", borderColor: colors.accent + "40" }]}>
                <Feather name="repeat" size={10} color={colors.accent} />
                <Text style={[styles.recurringBadgeText, { color: colors.accent }]}>Recurring</Text>
              </View>
            </View>

            {noAmountEvent ? (
              /* No-amount event (e.g. child support at $0 or frequency-only tracking) */
              <View style={[styles.noAmountCard, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Feather name="check-circle" size={22} color={colors.success} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.noAmountTitle, { color: colors.foreground }]}>Mark as Done</Text>
                  <Text style={[styles.noAmountDesc, { color: colors.mutedForeground }]}>
                    This occurrence will be recorded as completed for {fdf(defaultDate)}.
                  </Text>
                </View>
              </View>
            ) : (
              <>
                {/* Balance summary for this occurrence */}
                <View style={[styles.balanceCard, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                  <View style={styles.balanceRow}>
                    <Text style={[styles.balanceLabel, { color: colors.mutedForeground }]}>Amount due this cycle</Text>
                    <Text style={[styles.balanceTotalValue, { color: colors.foreground }]}>
                      ${event.amount.toFixed(2)}
                    </Text>
                  </View>
                  {balanceInfo.currentPaid > 0 && (
                    <View style={styles.balanceRow}>
                      <Text style={[styles.balanceLabel, { color: colors.success }]}>Already recorded</Text>
                      <Text style={[styles.balanceValue, { color: colors.success }]}>
                        −${balanceInfo.currentPaid.toFixed(2)}
                      </Text>
                    </View>
                  )}
                  {balanceInfo.currentPaid > 0 && (
                    <>
                      <View style={[styles.balanceDivider, { backgroundColor: colors.border }]} />
                      <View style={styles.balanceRow}>
                        <Text style={[styles.balanceTotalLabel, { color: colors.foreground }]}>Remaining</Text>
                        <Text style={[styles.balanceTotalValue, { color: balanceInfo.balance > 0 ? colors.destructive : colors.success }]}>
                          ${balanceInfo.balance.toFixed(2)}
                        </Text>
                      </View>
                    </>
                  )}
                </View>

                {/* Amount input */}
                <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>HOW MUCH ARE YOU PAYING?</Text>
                <View style={[styles.amountInputWrap, { backgroundColor: colors.muted, borderColor: isOverpay ? colors.warning : isPartial ? colors.destructive + "80" : colors.border }]}>
                  <Text style={[styles.amountDollar, { color: colors.accent }]}>$</Text>
                  <TextInput
                    style={[styles.amountInput, { color: colors.foreground }]}
                    value={payAmount}
                    onChangeText={setPayAmount}
                    keyboardType="decimal-pad"
                    placeholder={balanceInfo.balance.toFixed(2)}
                    placeholderTextColor={colors.mutedForeground}
                    returnKeyType="done"
                  />
                  {isPartial && (
                    <View style={[styles.partialTag, { backgroundColor: colors.warning + "20" }]}>
                      <Text style={[styles.partialTagText, { color: colors.warning }]}>Partial</Text>
                    </View>
                  )}
                  {isOverpay && (
                    <View style={[styles.partialTag, { backgroundColor: colors.success + "20" }]}>
                      <Text style={[styles.partialTagText, { color: colors.success }]}>Overpay</Text>
                    </View>
                  )}
                </View>
                {isPartial && (
                  <Text style={[styles.partialNote, { color: colors.mutedForeground }]}>
                    This occurrence will be recorded as partially paid (${parsedAmount.toFixed(2)} of ${event.amount.toFixed(2)}).
                  </Text>
                )}

                {/* Quick-fill buttons */}
                <View style={styles.quickRow}>
                  {[
                    { label: "Full", value: balanceInfo.balance },
                    { label: "Half", value: event.amount / 2 },
                    { label: `$${event.amount.toFixed(0)}`, value: event.amount },
                  ].map((q) => (
                    <TouchableOpacity
                      key={q.label}
                      onPress={() => { Haptics.selectionAsync(); setPayAmount(q.value.toFixed(2)); }}
                      style={[styles.quickBtn, {
                        backgroundColor: parseFloat(payAmount) === q.value ? colors.accent : colors.secondary,
                        borderColor: parseFloat(payAmount) === q.value ? colors.accent : colors.border,
                      }]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "700", color: parseFloat(payAmount) === q.value ? colors.accentForeground : colors.mutedForeground }}>
                        {q.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Scope selector */}
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>SCOPE</Text>

            <TouchableOpacity
              onPress={() => { Haptics.selectionAsync(); setScope("once"); }}
              style={[
                styles.scopeOption,
                {
                  backgroundColor: scope === "once" ? colors.success + "12" : colors.background,
                  borderColor: scope === "once" ? colors.success : colors.border,
                },
              ]}
            >
              <View style={[styles.scopeRadio, { borderColor: scope === "once" ? colors.success : colors.border }]}>
                {scope === "once" && <View style={[styles.scopeRadioDot, { backgroundColor: colors.success }]} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.scopeTitle, { color: colors.foreground }]}>This occurrence only</Text>
                <Text style={[styles.scopeDesc, { color: colors.mutedForeground }]}>
                  Records payment for {fdf(defaultDate)}. Series continues normally.
                </Text>
              </View>
              <View style={[styles.scopeIcon, { backgroundColor: colors.success + "18" }]}>
                <Feather name="check-circle" size={16} color={colors.success} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => { Haptics.selectionAsync(); setScope("end"); }}
              style={[
                styles.scopeOption,
                {
                  backgroundColor: scope === "end" ? colors.accent + "12" : colors.background,
                  borderColor: scope === "end" ? colors.accent : colors.border,
                },
              ]}
            >
              <View style={[styles.scopeRadio, { borderColor: scope === "end" ? colors.accent : colors.border }]}>
                {scope === "end" && <View style={[styles.scopeRadioDot, { backgroundColor: colors.accent }]} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.scopeTitle, { color: colors.foreground }]}>End the series</Text>
                <Text style={[styles.scopeDesc, { color: colors.mutedForeground }]}>
                  Records this and stops all future occurrences.
                </Text>
              </View>
              <View style={[styles.scopeIcon, { backgroundColor: colors.accent + "18" }]}>
                <Feather name="stop-circle" size={16} color={colors.accent} />
              </View>
            </TouchableOpacity>

            {scope === "end" && (
              <View style={[styles.endNote, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Feather name="info" size={13} color={colors.mutedForeground} />
                <Text style={[styles.endNoteText, { color: colors.mutedForeground }]}>
                  This series will end after {fdf(defaultDate)}. Past records are always kept.
                </Text>
              </View>
            )}
          </ScrollView>

          <TouchableOpacity
            onPress={handleConfirm}
            style={[
              styles.confirmBtn,
              { backgroundColor: (!noAmountEvent && parsedAmount <= 0) ? colors.border : scope === "end" ? colors.accent : colors.success },
            ]}
            disabled={!noAmountEvent && parsedAmount <= 0}
          >
            <Feather
              name={scope === "end" ? "stop-circle" : "check-circle"}
              size={18}
              color={scope === "end" ? colors.accentForeground : "#fff"}
            />
            <Text style={[styles.confirmText, { color: scope === "end" ? colors.accentForeground : "#fff" }]}>
              {noAmountEvent
                ? scope === "end" ? "End Series & Mark Done" : "Mark Done"
                : isPartial
                ? `Record $${parsedAmount.toFixed(2)} Payment`
                : scope === "end"
                ? "End Series & Mark Paid"
                : "Mark Paid"}
            </Text>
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
    gap: 12,
    maxHeight: "92%",
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
  },
  handle: { width: 38, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 4 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerIcon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 17, fontWeight: "800", letterSpacing: -0.2 },
  headerSub: { fontSize: 12, fontWeight: "500", marginTop: 1 },
  closeBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  dateCard: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 14, borderRadius: 16, borderWidth: 1,
  },
  dateLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5, marginBottom: 2 },
  dateValue: { fontSize: 15, fontWeight: "700" },
  recurringBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, borderWidth: 1 },
  recurringBadgeText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.3 },
  noAmountCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    padding: 16, borderRadius: 16, borderWidth: 1,
  },
  noAmountTitle: { fontSize: 15, fontWeight: "700", marginBottom: 3 },
  noAmountDesc: { fontSize: 12, fontWeight: "500", lineHeight: 17 },
  balanceCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  balanceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  balanceLabel: { fontSize: 12, fontWeight: "500" },
  balanceValue: { fontSize: 13, fontWeight: "700" },
  balanceDivider: { height: 1, marginVertical: 2 },
  balanceTotalLabel: { fontSize: 13, fontWeight: "800" },
  balanceTotalValue: { fontSize: 18, fontWeight: "900", letterSpacing: -0.3 },
  sectionLabel: { fontSize: 9, fontWeight: "800", letterSpacing: 1.5, marginTop: 4, marginBottom: 8 },
  amountInputWrap: {
    flexDirection: "row", alignItems: "center",
    borderRadius: 16, borderWidth: 1.5,
    paddingHorizontal: 16, paddingVertical: 10, gap: 6,
  },
  amountDollar: { fontSize: 24, fontWeight: "900" },
  amountInput: { flex: 1, fontSize: 32, fontWeight: "900", letterSpacing: -0.5 },
  partialTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  partialTagText: { fontSize: 10, fontWeight: "800" },
  partialNote: { fontSize: 11, fontWeight: "500", marginTop: 4, marginBottom: 4, paddingHorizontal: 4 },
  quickRow: { flexDirection: "row", gap: 8, marginBottom: 4 },
  quickBtn: { flex: 1, paddingVertical: 9, borderRadius: 12, borderWidth: 1, alignItems: "center" },
  scopeOption: {
    flexDirection: "row", alignItems: "flex-start", gap: 12,
    padding: 14, borderRadius: 18, borderWidth: 1.5, marginBottom: 10,
  },
  scopeRadio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: "center", justifyContent: "center", marginTop: 2 },
  scopeRadioDot: { width: 10, height: 10, borderRadius: 5 },
  scopeTitle: { fontSize: 14, fontWeight: "700", marginBottom: 3 },
  scopeDesc: { fontSize: 12, fontWeight: "500", lineHeight: 17 },
  scopeIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  endNote: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 12, borderRadius: 14, borderWidth: 1, marginBottom: 4 },
  endNoteText: { flex: 1, fontSize: 12, fontWeight: "500", lineHeight: 17 },
  confirmBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 9, padding: 17, borderRadius: 18, marginTop: 4,
  },
  confirmText: { fontSize: 15, fontWeight: "800", letterSpacing: 0.2 },
});
