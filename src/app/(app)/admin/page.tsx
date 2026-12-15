import { redirect } from "next/navigation";
import { requirePagePermission } from "@/lib/auth/page-guards";
import { Permission } from "@/lib/auth/permissions";

/** The admin area has only one section at this time. */
export default async function AdminPage() {
  await requirePagePermission(Permission.ReadAllConsultations);
  redirect("/admin/consultations");
}
