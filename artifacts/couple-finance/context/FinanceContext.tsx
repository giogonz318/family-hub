import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Platform } from "react-native";

import { EventCategory, FinanceEvent, MonthSummary, PaidBy } from "@/types";

const STORAGE_KEY = "@couple_finance_events_v2";

export interface MonthlyHistoryEntry {
  year: number;
  month: number;
  husbandSpent: number;
  wifeSpent: number;
  jointSpent: number;
  totalSpent: number;
  eventCount: number;
}

interface FinanceContextType {
  events: FinanceEvent[];
  addEvent: (event: Omit<FinanceEvent, "id" | "createdAt">) => Promise<void>;
  updateEvent: (id: string, event: Partial<FinanceEvent>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  markPaid: (id: string) => Promise<void>;
  getMonthSummary: (year: number, month: number) => MonthSummary;
  getEventsForMonth: (year: number, month: number) => FinanceEvent[];
  getEventsForDate: (date: string) => FinanceEvent[];
  getUpcomingEvents: () => FinanceEvent[];
  getMonthlyHistory: (limit?: number) => MonthlyHistoryEntry[];
  getAllTimeTotals: () => { husband: number; wife: number; joint: number; total: number; partner1Owed: number; partner2Owed: number };
  markOccurrencePaid: (id: string, date: string, scope: "once" | "end", amount?: number) => Promise<void>;
  endRecurringSeries: (id: string) => Promise<void>;
  clearAllEvents: () => Promise<void>;
  syncWithCode: (code: string) => Promise<{ success: boolean; message: string; count: number }>;
  setSyncCode: (code: string) => void;
  isLoading: boolean;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function requestNotificationPermission() {
  if (Platform.OS === "web") return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

async function scheduleReminder(event: FinanceEvent) {
  if (Platform.OS === "web") return;
  const granted = await requestNotificationPermission();
  if (!granted) return;

  try {
    // Cancel any existing reminder for this event
    await Notifications.cancelScheduledNotificationAsync(`reminder-${event.id}`).catch(() => {});

    if (event.isPaid) return;

    // For appointments: remind X minutes before
    if (event.eventType === "appointment" && event.time && event.reminderMinutesBefore) {
      const [h, m] = event.time.split(":").map(Number);
      const apptDate = new Date(event.date + "T00:00:00");
      apptDate.setHours(h, m, 0, 0);
      const reminderDate = new Date(apptDate.getTime() - event.reminderMinutesBefore * 60000);
      if (reminderDate > new Date()) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `Upcoming: ${event.title}`,
            body: `Your appointment starts in ${event.reminderMinutesBefore} minute(s).`,
            data: { eventId: event.id },
          },
          trigger: reminderDate,
          identifier: `reminder-${event.id}`,
        });
      }
      return;
    }

    // For bills: remind X days before due date
    if (event.dueDate && event.reminderDaysBefore) {
      const dueDate = new Date(event.dueDate + "T09:00:00");
      const reminderDate = new Date(dueDate);
      reminderDate.setDate(reminderDate.getDate() - event.reminderDaysBefore);
      if (reminderDate > new Date()) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `Bill Due Soon: ${event.title}`,
            body: `$${event.amount.toFixed(2)} due in ${event.reminderDaysBefore} day(s). Paid by: ${event.paidBy.charAt(0).toUpperCase() + event.paidBy.slice(1)}.`,
            data: { eventId: event.id },
          },
          trigger: reminderDate,
          identifier: `reminder-${event.id}`,
        });
      }
    }
  } catch (e) {}
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<FinanceEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const autoSyncCodeRef = React.useRef<string>("");

  const fireAutoSync = React.useCallback(async (currentEvents: FinanceEvent[]) => {
    const code = autoSyncCodeRef.current?.toUpperCase().trim();
    if (!code || code.length !== 6) return;
    try {
      const base = process.env.EXPO_PUBLIC_DOMAIN
        ? `https://${process.env.EXPO_PUBLIC_DOMAIN}/api-server/api`
        : "/api";
      await fetch(`${base}/sync/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: currentEvents }),
      });
    } catch (_) {}
  }, []);

  const setSyncCode = React.useCallback((code: string) => {
    autoSyncCodeRef.current = code;
  }, []);

  useEffect(() => {
    loadEvents();
    if (Platform.OS !== "web") {
      requestNotificationPermission();
    }
  }, []);

  const loadEvents = async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) {
        setEvents(JSON.parse(data));
      } else {
        const seedEvents = createSeedData();
        setEvents(seedEvents);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(seedEvents));
      }
    } catch (e) {
    } finally {
      setIsLoading(false);
    }
  };

  const saveEvents = async (newEvents: FinanceEvent[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newEvents));
    } catch (e) {}
  };

  const addEvent = useCallback(
    async (event: Omit<FinanceEvent, "id" | "createdAt">) => {
      const newEvent: FinanceEvent = {
        ...event,
        id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
        createdAt: new Date().toISOString(),
      };
      const updated = [newEvent, ...events];
      setEvents(updated);
      await saveEvents(updated);
      await scheduleReminder(newEvent);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      fireAutoSync(updated);
    },
    [events, fireAutoSync]
  );

  const updateEvent = useCallback(
    async (id: string, partial: Partial<FinanceEvent>) => {
      const updated = events.map((e) => (e.id === id ? { ...e, ...partial } : e));
      setEvents(updated);
      await saveEvents(updated);
      const updatedEvent = updated.find((e) => e.id === id);
      if (updatedEvent) await scheduleReminder(updatedEvent);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      fireAutoSync(updated);
    },
    [events, fireAutoSync]
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      const updated = events.filter((e) => e.id !== id);
      setEvents(updated);
      await saveEvents(updated);
      if (Platform.OS !== "web") {
        await Notifications.cancelScheduledNotificationAsync(`reminder-${id}`).catch(() => {});
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      fireAutoSync(updated);
    },
    [events, fireAutoSync]
  );

  const markPaid = useCallback(
    async (id: string) => {
      const updated = events.map((e) => (e.id === id ? { ...e, isPaid: true } : e));
      setEvents(updated);
      await saveEvents(updated);
      if (Platform.OS !== "web") {
        await Notifications.cancelScheduledNotificationAsync(`reminder-${id}`).catch(() => {});
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      fireAutoSync(updated);
    },
    [events, fireAutoSync]
  );

  const getMonthSummary = useCallback(
    (year: number, month: number): MonthSummary => {
      const monthEvents = events.filter((e) => {
        const d = new Date(e.date);
        return d.getFullYear() === year && d.getMonth() === month;
      });

      const byCategory: Record<string, number> = {};
      let husbandSpent = 0;
      let wifeSpent = 0;
      let jointSpent = 0;

      let partner1Owed = 0;
      let partner2Owed = 0;

      monthEvents.forEach((e) => {
        if (e.eventType === "expense" && e.amount > 0) {
          byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
          if (e.paidBy === "husband") husbandSpent += e.amount;
          else if (e.paidBy === "wife") wifeSpent += e.amount;
          else jointSpent += e.amount;
          const sp = e.splitPercent ?? (e.paidBy === "husband" ? 100 : e.paidBy === "wife" ? 0 : 50);
          partner1Owed += e.amount * sp / 100;
          partner2Owed += e.amount * (100 - sp) / 100;
        }
      });

      const unpaidCount = events.filter((e) => {
        if (e.isPaid || e.eventType === "appointment") return false;
        const d = new Date(e.dueDate || e.date);
        return d.getFullYear() === year && d.getMonth() === month;
      }).length;

      const now = new Date();
      const upcomingCount = events.filter((e) => {
        if (e.isPaid || e.eventType === "appointment") return false;
        const d = new Date(e.dueDate || e.date);
        return d > now;
      }).length;

      const appointmentCount = monthEvents.filter((e) => e.eventType === "appointment").length;

      return {
        totalSpent: husbandSpent + wifeSpent + jointSpent,
        husbandSpent,
        wifeSpent,
        jointSpent,
        partner1Owed,
        partner2Owed,
        byCategory,
        unpaidCount,
        upcomingCount,
        appointmentCount,
      };
    },
    [events]
  );

  const getEventsForMonth = useCallback(
    (year: number, month: number): FinanceEvent[] => {
      return events.filter((e) => {
        const d = new Date(e.date);
        return d.getFullYear() === year && d.getMonth() === month;
      });
    },
    [events]
  );

  const getEventsForDate = useCallback(
    (date: string): FinanceEvent[] => {
      return events
        .filter((e) => (e.dueDate || e.date).startsWith(date))
        .sort((a, b) => {
          if (a.time && b.time) return a.time.localeCompare(b.time);
          if (a.time) return -1;
          if (b.time) return 1;
          return 0;
        });
    },
    [events]
  );

  const markOccurrencePaid = useCallback(
    async (id: string, date: string, scope: "once" | "end", amount?: number) => {
      let updated: FinanceEvent[];
      if (scope === "end") {
        updated = events.map((e) => {
          if (e.id !== id) return e;
          const payment = amount != null
            ? { occurrencePayments: [...(e.occurrencePayments || []), { date, amount }] }
            : {};
          return { ...e, ...payment, isEnded: true, recurringEndDate: date };
        });
      } else {
        updated = events.map((e) => {
          if (e.id !== id) return e;
          const newPayments = [...(e.occurrencePayments || []), { date, amount: amount ?? e.amount }];
          const isFullPayment = amount == null || amount >= e.amount;
          return {
            ...e,
            occurrencePayments: newPayments,
            paidOccurrences: isFullPayment
              ? [...(e.paidOccurrences || []), date]
              : (e.paidOccurrences || []),
          };
        });
      }
      setEvents(updated);
      await saveEvents(updated);
      if (Platform.OS !== "web") {
        await Notifications.cancelScheduledNotificationAsync(`reminder-${id}`).catch(() => {});
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      fireAutoSync(updated);
    },
    [events, fireAutoSync]
  );

  const endRecurringSeries = useCallback(
    async (id: string) => {
      const today = new Date().toISOString().split("T")[0];
      const updated = events.map((e) =>
        e.id === id ? { ...e, isEnded: true, recurringEndDate: today } : e
      );
      setEvents(updated);
      await saveEvents(updated);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      fireAutoSync(updated);
    },
    [events, fireAutoSync]
  );

  const clearAllEvents = useCallback(async () => {
    setEvents([]);
    await AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  const syncWithCode = useCallback(
    async (code: string): Promise<{ success: boolean; message: string; count: number }> => {
      const upperCode = code.toUpperCase().trim();
      if (upperCode.length !== 6) {
        return { success: false, message: "Code must be 6 characters", count: 0 };
      }
      try {
        const base = process.env.EXPO_PUBLIC_DOMAIN
          ? `https://${process.env.EXPO_PUBLIC_DOMAIN}/api-server/api`
          : "/api";
        const res = await fetch(`${base}/sync/${upperCode}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ events }),
        });
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const data = await res.json();
        const merged: FinanceEvent[] = data.events || [];
        setEvents(merged);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return { success: true, message: "Synced successfully", count: merged.length };
      } catch (e: any) {
        return { success: false, message: e?.message || "Sync failed", count: 0 };
      }
    },
    [events]
  );

  const getMonthlyHistory = useCallback((limit = 12): MonthlyHistoryEntry[] => {
    const map: Record<string, MonthlyHistoryEntry> = {};
    events.forEach((e) => {
      if (e.eventType !== "expense") return;
      const d = new Date(e.date);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (!map[key]) {
        map[key] = { year: d.getFullYear(), month: d.getMonth(), husbandSpent: 0, wifeSpent: 0, jointSpent: 0, totalSpent: 0, eventCount: 0 };
      }
      const amt = e.amount || 0;
      if (e.paidBy === "husband") map[key].husbandSpent += amt;
      else if (e.paidBy === "wife") map[key].wifeSpent += amt;
      else map[key].jointSpent += amt;
      map[key].totalSpent += amt;
      map[key].eventCount += 1;
    });
    return Object.values(map)
      .sort((a, b) => b.year !== a.year ? b.year - a.year : b.month - a.month)
      .slice(0, limit);
  }, [events]);

  const getAllTimeTotals = useCallback(() => {
    let husband = 0, wife = 0, joint = 0;
    let partner1Owed = 0, partner2Owed = 0;
    events.forEach((e) => {
      if (e.eventType !== "expense") return;
      if (e.paidBy === "husband") husband += e.amount;
      else if (e.paidBy === "wife") wife += e.amount;
      else joint += e.amount;
      const sp = e.splitPercent ?? (e.paidBy === "husband" ? 100 : e.paidBy === "wife" ? 0 : 50);
      partner1Owed += e.amount * sp / 100;
      partner2Owed += e.amount * (100 - sp) / 100;
    });
    return { husband, wife, joint, total: husband + wife + joint, partner1Owed, partner2Owed };
  }, [events]);

  const getUpcomingEvents = useCallback((): FinanceEvent[] => {
    const now = new Date();
    const in30 = new Date(now);
    in30.setDate(in30.getDate() + 30);
    return events
      .filter((e) => {
        if (e.isPaid) return false;
        const d = new Date(e.dueDate || e.date);
        return d >= now && d <= in30;
      })
      .sort(
        (a, b) =>
          new Date(a.dueDate || a.date).getTime() -
          new Date(b.dueDate || b.date).getTime()
      );
  }, [events]);

  return (
    <FinanceContext.Provider
      value={{
        events,
        addEvent,
        updateEvent,
        deleteEvent,
        markPaid,
        getMonthSummary,
        getEventsForMonth,
        getEventsForDate,
        getUpcomingEvents,
        getMonthlyHistory,
        getAllTimeTotals,
        markOccurrencePaid,
        endRecurringSeries,
        clearAllEvents,
        syncWithCode,
        setSyncCode,
        isLoading,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used within FinanceProvider");
  return ctx;
}

function makeDate(dayOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return d.toISOString().split("T")[0];
}

function createSeedData(): FinanceEvent[] {
  return [
    {
      id: "seed1",
      title: "Rent",
      amount: 2850,
      category: "rent",
      eventType: "expense",
      paidBy: "husband",
      splitPercent: 50,
      date: makeDate(-5),
      dueDate: makeDate(25),
      isPaid: true,
      isRecurring: true,
      recurringInterval: "monthly",
      reminderDaysBefore: 3,
      createdAt: new Date().toISOString(),
    },
    {
      id: "seed2",
      title: "Whole Foods",
      amount: 214.80,
      category: "groceries",
      eventType: "expense",
      paidBy: "wife",
      splitPercent: 50,
      date: makeDate(-2),
      isPaid: true,
      isRecurring: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "seed3",
      title: "Electric Bill",
      amount: 118.50,
      category: "utilities",
      eventType: "expense",
      paidBy: "joint",
      splitPercent: 50,
      date: makeDate(0),
      dueDate: makeDate(7),
      isPaid: false,
      isRecurring: true,
      recurringInterval: "monthly",
      reminderDaysBefore: 2,
      createdAt: new Date().toISOString(),
    },
    {
      id: "seed4",
      title: "Netflix",
      amount: 22.99,
      category: "subscription",
      eventType: "expense",
      paidBy: "wife",
      splitPercent: 50,
      date: makeDate(3),
      dueDate: makeDate(3),
      isPaid: false,
      isRecurring: true,
      recurringInterval: "monthly",
      reminderDaysBefore: 1,
      createdAt: new Date().toISOString(),
    },
    {
      id: "seed5",
      title: "Internet",
      amount: 89.99,
      category: "utilities",
      eventType: "expense",
      paidBy: "husband",
      splitPercent: 50,
      date: makeDate(5),
      dueDate: makeDate(5),
      isPaid: false,
      isRecurring: true,
      recurringInterval: "monthly",
      reminderDaysBefore: 2,
      createdAt: new Date().toISOString(),
    },
    {
      id: "seed6",
      title: "Car Insurance",
      amount: 186,
      category: "insurance",
      eventType: "expense",
      paidBy: "joint",
      splitPercent: 50,
      date: makeDate(12),
      dueDate: makeDate(12),
      isPaid: false,
      isRecurring: true,
      recurringInterval: "monthly",
      reminderDaysBefore: 5,
      createdAt: new Date().toISOString(),
    },
    // Kids
    {
      id: "seed7",
      title: "Emma's Piano Lesson",
      amount: 0,
      category: "kids-activity",
      eventType: "appointment",
      paidBy: "wife",
      date: makeDate(2),
      time: "15:30",
      isPaid: false,
      isRecurring: true,
      recurringInterval: "weekly",
      reminderMinutesBefore: 30,
      createdAt: new Date().toISOString(),
    },
    {
      id: "seed8",
      title: "School Supplies",
      amount: 76.40,
      category: "kids-school",
      eventType: "expense",
      paidBy: "wife",
      date: makeDate(-3),
      isPaid: true,
      isRecurring: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "seed9",
      title: "Pediatrician Checkup",
      amount: 40,
      category: "kids-appointment",
      eventType: "appointment",
      paidBy: "husband",
      date: makeDate(8),
      time: "10:00",
      isPaid: false,
      isRecurring: false,
      reminderMinutesBefore: 60,
      notes: "Annual checkup — bring insurance card",
      createdAt: new Date().toISOString(),
    },
    // Self
    {
      id: "seed10",
      title: "Dentist — Sarah",
      amount: 0,
      category: "self-appointment",
      eventType: "appointment",
      paidBy: "wife",
      date: makeDate(4),
      time: "09:00",
      isPaid: false,
      isRecurring: false,
      reminderMinutesBefore: 60,
      notes: "Downtown office — parking on 3rd",
      createdAt: new Date().toISOString(),
    },
    {
      id: "seed11",
      title: "Gym Membership",
      amount: 54,
      category: "self-wellness",
      eventType: "expense",
      paidBy: "husband",
      date: makeDate(1),
      dueDate: makeDate(1),
      isPaid: false,
      isRecurring: true,
      recurringInterval: "monthly",
      reminderDaysBefore: 1,
      createdAt: new Date().toISOString(),
    },
    // Dog
    {
      id: "seed12",
      title: "Max — Vet Checkup",
      amount: 0,
      category: "dog-appointment",
      eventType: "appointment",
      paidBy: "joint",
      date: makeDate(6),
      time: "11:30",
      isPaid: false,
      isRecurring: false,
      reminderMinutesBefore: 45,
      notes: "Bring vaccination records",
      createdAt: new Date().toISOString(),
    },
    {
      id: "seed13",
      title: "Dog Food & Treats",
      amount: 62.50,
      category: "dog-supplies",
      eventType: "expense",
      paidBy: "husband",
      date: makeDate(-4),
      isPaid: true,
      isRecurring: false,
      createdAt: new Date().toISOString(),
    },
  ];
}
