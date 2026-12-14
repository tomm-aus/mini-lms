import { redirect } from "next/navigation";
import { requirePagePermission } from "@/lib/auth/page-guards";
import { Permission } from "@/lib/auth/permissions";

/** The admin area has one section so far. */
export default async function AdminPage() {
  await requirePagePermission(Permission.ReadAllConsultations);
  redirect("/admin/consultations");
}
