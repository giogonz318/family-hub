import { EventCategory, FinanceEvent } from "@/types";

export type DateFormat = "dmy" | "mdy";

const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MONTHS_LONG  = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS_LONG    = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

export function formatAmount(amount: number): string {
  if (amount === 0) return "—";
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(dateStr: string, format: DateFormat = "dmy"): string {
  const date = new Date(dateStr + "T00:00:00");
  const now = new Date();
  const diff = Math.floor(
    (date.getTime() - now.setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24)
  );
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (format === "mdy") return `${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}`;
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export function formatFullDate(dateStr: string, format: DateFormat = "dmy"): string {
  const date = new Date(dateStr + "T00:00:00");
  const weekday = DAYS_LONG[date.getDay()];
  const day = date.getDate();
  const month = MONTHS_LONG[date.getMonth()];
  const year = date.getFullYear();
  if (format === "mdy") return `${weekday}, ${month} ${day}, ${year}`;
  return `${weekday}, ${day} ${month} ${year}`;
}

export function formatCalendarDayHeader(dateStr: string, format: DateFormat = "dmy"): string {
  const date = new Date(dateStr + "T00:00:00");
  const now = new Date();
  const diff = Math.floor(
    (date.getTime() - now.setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24)
  );
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  const weekday = DAYS_LONG[date.getDay()];
  const day = date.getDate();
  const month = MONTHS_SHORT[date.getMonth()];
  if (format === "mdy") return `${weekday}, ${month} ${day}`;
  return `${weekday}, ${day} ${month}`;
}

export function formatTime(timeStr: string): string {
  const [h, m] = timeStr.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function getDayName(dateStr: string): string {
  return DAYS_LONG[new Date(dateStr + "T00:00:00").getDay()];
}

function ordinalSuffix(n: number): string {
  if (n === 1) return "st";
  if (n === 2) return "nd";
  if (n === 3) return "rd";
  return "th";
}

export function getRecurringLabel(event: FinanceEvent): string {
  if (!event.isRecurring) return "";
  const date = new Date(event.date + "T00:00:00");
  const dayName = DAYS_LONG[date.getDay()];
  const dayNum  = date.getDate();
  if (event.recurringInterval === "weekly")    return `Every ${dayName}`;
  if (event.recurringInterval === "biweekly")  return `Every other ${dayName}`;
  if (event.recurringInterval === "monthly")   return `${dayNum}${ordinalSuffix(dayNum)} of month`;
  if (event.recurringInterval === "yearly")  return `Yearly · ${dayName} ${dayNum} ${MONTHS_SHORT[date.getMonth()]}`;
  return "Recurring";
}

/** Returns true if `event` has an occurrence on `dateStr` (YYYY-MM-DD). */
export function isOccurrenceOnDate(event: FinanceEvent, dateStr: string): boolean {
  const eventDateStr = event.date.split("T")[0];

  // If the series has been ended, don't generate occurrences past the end date
  if (event.isEnded && event.recurringEndDate && dateStr > event.recurringEndDate) {
    return false;
  }

  if (eventDateStr === dateStr) return true;

  if (!event.isRecurring || !event.recurringInterval) {
    if (event.dueDate && event.dueDate.split("T")[0] === dateStr) return true;
    return false;
  }

  const originDate = new Date(eventDateStr + "T00:00:00");
  const targetDate = new Date(dateStr + "T00:00:00");

  if (targetDate <= originDate) return false;

  if (event.recurringInterval === "weekly") {
    if (targetDate.getDay() !== originDate.getDay()) return false;
    const diffDays = Math.round(
      (targetDate.getTime() - originDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    return diffDays % 7 === 0;
  }

  if (event.recurringInterval === "biweekly") {
    if (targetDate.getDay() !== originDate.getDay()) return false;
    const diffDays = Math.round(
      (targetDate.getTime() - originDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    return diffDays % 14 === 0;
  }

  if (event.recurringInterval === "monthly") {
    return targetDate.getDate() === originDate.getDate();
  }

  if (event.recurringInterval === "yearly") {
    return (
      targetDate.getDate() === originDate.getDate() &&
      targetDate.getMonth() === originDate.getMonth()
    );
  }

  return false;
}

export function getCategoryGroup(category: EventCategory): "finance" | "kids" | "self" | "dog" | "other" {
  if (["bill","groceries","utilities","rent","insurance","subscription","dining","entertainment","transport","clothing","health","child-support"].includes(category)) return "finance";
  if (["kids-school","kids-activity","kids-appointment"].includes(category)) return "kids";
  if (["self-appointment","self-wellness"].includes(category)) return "self";
  if (["dog-appointment","dog-supplies"].includes(category)) return "dog";
  return "other";
}

export function getCategoryIcon(category: EventCategory): string {
  const icons: Record<EventCategory, string> = {
    bill: "file-text",
    groceries: "shopping-cart",
    utilities: "zap",
    rent: "home",
    insurance: "shield",
    subscription: "tv",
    dining: "coffee",
    entertainment: "film",
    transport: "truck",
    health: "heart",
    clothing: "tag",
    "child-support": "users",
    "kids-school": "book-open",
    "kids-activity": "star",
    "kids-appointment": "user",
    "self-appointment": "calendar",
    "self-wellness": "heart",
    "dog-appointment": "activity",
    "dog-supplies": "package",
    other: "circle",
  };
  return icons[category] || "circle";
}

export function getCategoryLabel(category: EventCategory): string {
  const labels: Record<EventCategory, string> = {
    bill: "Bill",
    groceries: "Groceries",
    utilities: "Utilities",
    rent: "Rent / Mortgage",
    insurance: "Insurance",
    subscription: "Subscription",
    dining: "Dining",
    entertainment: "Entertainment",
    transport: "Transport",
    health: "Health",
    clothing: "Clothing",
    "child-support": "Child Support",
    "kids-school": "School",
    "kids-activity": "Kids Activity",
    "kids-appointment": "Kids Appt.",
    "self-appointment": "My Appointment",
    "self-wellness": "Wellness",
    "dog-appointment": "Dog Appt.",
    "dog-supplies": "Pet Supplies",
    other: "Other",
  };
  return labels[category] || category;
}

export function getGroupLabel(group: string): string {
  const labels: Record<string, string> = {
    finance: "Finance",
    kids: "Kids",
    self: "Self",
    dog: "Dog",
    other: "Other",
  };
  return labels[group] || group;
}

export function getMonthName(month: number): string {
  return MONTHS_LONG[month];
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

/** Returns true if this specific occurrence date has been marked paid. */
export function isOccurrencePaid(event: FinanceEvent, dateStr: string): boolean {
  if (event.isPaid) return true;
  // Exact match in paidOccurrences
  if (event.paidOccurrences?.includes(dateStr)) return true;
  // occurrencePayments: if total paid for this exact date >= event.amount (or event.amount is 0 = just check presence)
  if (event.occurrencePayments) {
    if (event.amount <= 0) {
      return event.occurrencePayments.some((p) => p.date === dateStr);
    }
    const totalPaid = event.occurrencePayments
      .filter((p) => p.date === dateStr)
      .reduce((sum, p) => sum + p.amount, 0);
    if (totalPaid >= event.amount) return true;
  }
  return false;
}

/** Returns true if the category is a "bill" type (recurring fixed obligation). */
export function isBillCategory(category: EventCategory): boolean {
  return ["bill", "rent", "utilities", "insurance", "subscription", "child-support"].includes(category);
}

/** Enumerate all occurrence dates for a recurring event up to and including endDateStr. */
export function getOccurrenceDatesUpto(event: FinanceEvent, endDateStr: string): string[] {
  const originStr = event.date.split("T")[0];
  const endDate = new Date(endDateStr + "T00:00:00");
  const dates: string[] = [originStr];

  if (!event.isRecurring || !event.recurringInterval) return dates;

  const seriesEnd = event.recurringEndDate || null;
  let cursor = new Date(originStr + "T00:00:00");

  for (let i = 0; i < 500; i++) {
    const next = new Date(cursor);
    if (event.recurringInterval === "weekly")   next.setDate(next.getDate() + 7);
    else if (event.recurringInterval === "biweekly") next.setDate(next.getDate() + 14);
    else if (event.recurringInterval === "monthly") next.setMonth(next.getMonth() + 1);
    else if (event.recurringInterval === "yearly")  next.setFullYear(next.getFullYear() + 1);
    else break;

    if (next > endDate) break;
    const nextStr = next.toISOString().split("T")[0];
    if (seriesEnd && nextStr > seriesEnd) break;
    dates.push(nextStr);
    cursor = next;
  }

  return dates;
}

/**
 * Compute balance info for a single occurrence of a recurring event.
 * Each occurrence is independent — no cross-cycle carryover.
 */
export function getRecurringBalance(
  event: FinanceEvent,
  currentDateStr: string
): { carryover: number; currentPaid: number; totalDue: number; balance: number } {
  const totalDue = event.amount;

  const currentPaid = (event.occurrencePayments || [])
    .filter((p) => p.date === currentDateStr)
    .reduce((s, p) => s + p.amount, 0);

  const balance = Math.max(0, totalDue - currentPaid);

  return { carryover: 0, currentPaid, totalDue, balance };
}

export function isSameDay(a: string, b: string): boolean {
  return a.split("T")[0] === b.split("T")[0];
}

export function toDateString(date: Date): string {
  return date.toISOString().split("T")[0];
}

export const CATEGORY_GROUPS: {
  group: string;
  label: string;
  categories: EventCategory[];
  icon: string;
}[] = [
  {
    group: "finance",
    label: "Finance",
    icon: "dollar-sign",
    categories: ["bill", "groceries", "utilities", "rent", "insurance", "subscription", "dining", "entertainment", "transport", "clothing", "health", "child-support"],
  },
  {
    group: "kids",
    label: "Kids",
    icon: "star",
    categories: ["kids-school", "kids-activity", "kids-appointment"],
  },
  {
    group: "self",
    label: "Self",
    icon: "user",
    categories: ["self-appointment", "self-wellness"],
  },
  {
    group: "dog",
    label: "Dog",
    icon: "activity",
    categories: ["dog-appointment", "dog-supplies"],
  },
  {
    group: "other",
    label: "Other",
    icon: "more-horizontal",
    categories: ["other"],
  },
];

export const ALL_CATEGORIES: EventCategory[] = CATEGORY_GROUPS.flatMap((g) => g.categories);
