import { NextResponse } from "next/server";
import { getConsultationStats } from "@/features/consultations/server/consultations";
import { apiRoute } from "@/lib/api/api-route";
import { requirePermission } from "@/lib/auth/guards";

export const GET = apiRoute(async () => {
  const { supabase, user } = await requirePermission(
    "consultations.manage_own",
  );
  const stats = await getConsultationStats(supabase, user.id);
  return NextResponse.json({ data: stats });
});
