import { redirect } from "next/navigation";

/** The admin area has one section so far. That page checks access. */
export default function AdminPage() {
  redirect("/admin/consultations");
}
