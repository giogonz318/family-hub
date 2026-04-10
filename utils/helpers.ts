import { EventCategory, EventType } from "@/types";

export function formatAmount(amount: number): string {
  if (amount === 0) return "—";
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  const now = new Date();
  const diff = Math.floor(
    (date.getTime() - now.setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24)
  );
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatFullDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatTime(timeStr: string): string {
  const [h, m] = timeStr.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function getCategoryGroup(category: EventCategory): "finance" | "kids" | "self" | "dog" | "other" {
  if (["bill","groceries","utilities","rent","insurance","subscription","dining","entertainment","transport","clothing","health"].includes(category)) return "finance";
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
  return new Date(2024, month).toLocaleDateString("en-US", { month: "long" });
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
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
    categories: ["bill", "groceries", "utilities", "rent", "insurance", "subscription", "dining", "entertainment", "transport", "clothing", "health"],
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
