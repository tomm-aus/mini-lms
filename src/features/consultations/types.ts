export type ConsultationStatus = "scheduled" | "completed" | "cancelled";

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

export interface ConsultationPage {
  data: Consultation[];
  nextCursor: string | null;
}
