export type PaidBy = "husband" | "wife" | "joint";

export type EventCategory =
  // Finance
  | "bill"
  | "groceries"
  | "utilities"
  | "rent"
  | "insurance"
  | "subscription"
  | "dining"
  | "entertainment"
  | "transport"
  | "clothing"
  | "child-support"
  // Kids
  | "kids-school"
  | "kids-activity"
  | "kids-appointment"
  // Self
  | "self-appointment"
  | "self-wellness"
  // Dog
  | "dog-appointment"
  | "dog-supplies"
  // Other
  | "health"
  | "other";

export type EventType = "expense" | "appointment";

export interface FinanceEvent {
  id: string;
  title: string;
  amount: number;
  category: EventCategory;
  eventType: EventType;
  paidBy: PaidBy;
  splitPercent?: number; // partner1's % of responsibility (0-100); defaults: husband=100, wife=0, joint=50
  requestedBy?: string;  // free-form name of who requested/needs this expense
  paidOccurrences?: string[]; // YYYY-MM-DD dates where a single occurrence was marked paid
  occurrencePayments?: { date: string; amount: number }[]; // partial/full payments per occurrence date
  recurringEndDate?: string;  // YYYY-MM-DD — no new occurrences generated after this date
  isEnded?: boolean;          // user explicitly ended the recurring series
  customColor?: string;       // hex color for non-appointment, non-bill events (user-selected)
  date: string;
  time?: string; // HH:MM for appointments
  dueDate?: string;
  isPaid: boolean;
  isRecurring: boolean;
  recurringInterval?: "weekly" | "biweekly" | "monthly" | "yearly";
  notes?: string;
  reminderDaysBefore?: number;
  reminderMinutesBefore?: number; // for appointments
  createdAt: string;
}

export interface MonthSummary {
  totalSpent: number;
  husbandSpent: number;
  wifeSpent: number;
  jointSpent: number;
  partner1Owed: number;
  partner2Owed: number;
  byCategory: Record<string, number>;
  unpaidCount: number;
  upcomingCount: number;
  appointmentCount: number;
}

export interface CalendarDay {
  date: string;
  events: FinanceEvent[];
  hasUnpaid: boolean;
  totalAmount: number;
}
