import type { Metadata } from "next";
import { AdminConsultations } from "@/features/consultations/components/admin-consultations";
import { requirePagePermission } from "@/lib/auth/page-guards";
import { Permission } from "@/lib/auth/permissions";

export const metadata: Metadata = { title: "All consultations | Mini LMS" };

export default async function AdminConsultationsPage() {
  await requirePagePermission(Permission.ReadAllConsultations);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-display text-4xl font-extrabold tracking-tight">
          All consultations
        </h1>
        <p className="text-muted-foreground">
          Every student’s bookings, latest first. This view is read-only.
        </p>
      </div>
      <AdminConsultations />
    </div>
  );
}
