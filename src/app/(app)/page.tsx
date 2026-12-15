import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth/page-guards";
import { hasPermission, Permission } from "@/lib/auth/permissions";

/** Sends each user to the first area that their permissions allow. */
export default async function HomePage() {
  const { user } = await requirePageUser();
  if (hasPermission(user, Permission.ManageOwnConsultations)) {
    redirect("/dashboard");
  }
  if (hasPermission(user, Permission.ReadAllConsultations)) {
    redirect("/admin/consultations");
  }

  return <p>Your account does not have access to anything yet.</p>;
}
