import { redirect } from "next/navigation";
import { requirePagePermission } from "@/lib/auth/page-guards";

/** The admin area has one section so far. */
export default async function AdminPage() {
  await requirePagePermission("consultations.read_all");
  redirect("/admin/consultations");
}
