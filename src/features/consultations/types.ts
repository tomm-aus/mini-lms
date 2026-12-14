export type ConsultationStatus = "scheduled" | "completed" | "cancelled";

/** "todo" is scheduled, soonest first. "done" is the rest, latest first. */
export type ConsultationView = "todo" | "done";

/** The API's shape. Database names never leave the server. */
export interface Consultation {
  id: string;
  firstName: string;
  lastName: string;
  reason: string;
  scheduledAt: string;
  status: ConsultationStatus;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface ConsultationStats {
  upcoming: number;
  overdue: number;
  completed: number;
}

export interface ConsultationPage {
  data: Consultation[];
  nextCursor: string | null;
}
