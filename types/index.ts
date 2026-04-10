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
  date: string;
  time?: string; // HH:MM for appointments
  dueDate?: string;
  isPaid: boolean;
  isRecurring: boolean;
  recurringInterval?: "weekly" | "monthly" | "yearly";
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
