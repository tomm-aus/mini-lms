import type { Metadata } from "next";
import { StudentDashboard } from "@/features/consultations/components/student-dashboard";
import { requirePagePermission } from "@/lib/auth/page-guards";

export const metadata: Metadata = { title: "My consultations | Mini LMS" };

export default async function DashboardPage() {
  const { firstName, lastName } = await requirePagePermission(
    "consultations.manage_own",
  );
  return <StudentDashboard firstName={firstName} lastName={lastName} />;
}
