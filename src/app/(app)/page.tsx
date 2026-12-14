import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth/page-guards";
import { hasPermission } from "@/lib/auth/permissions";

/** Sends each user to the first area their permissions allow. */
export default async function HomePage() {
  const { user } = await requirePageUser();
  if (hasPermission(user, "consultations.manage_own")) redirect("/dashboard");
  if (hasPermission(user, "consultations.read_all")) {
    redirect("/admin/consultations");
  }

  return <p>Your account does not have access to anything yet.</p>;
}
