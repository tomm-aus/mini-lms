import { NextResponse } from "next/server";
import { getConsultationStats } from "@/features/consultations/server/consultations";
import { apiRoute } from "@/lib/api/api-route";
import { requirePermission } from "@/lib/auth/guards";
import { Permission } from "@/lib/auth/permissions";

export const GET = apiRoute(async () => {
  const { supabase, user } = await requirePermission(
    Permission.ManageOwnConsultations,
  );
  const stats = await getConsultationStats(supabase, user.id);
  return NextResponse.json({ data: stats });
});
