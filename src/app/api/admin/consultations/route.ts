import { NextResponse } from "next/server";
import { listAllConsultationsSchema } from "@/features/consultations/schemas";
import { listConsultations } from "@/features/consultations/server/consultations";
import { apiRoute } from "@/lib/api/api-route";
import { parseQuery } from "@/lib/api/parse";
import { requirePermission } from "@/lib/auth/guards";

export const GET = apiRoute(async (request) => {
  const { supabase } = await requirePermission("consultations.read_all");
  const options = parseQuery(request, listAllConsultationsSchema);
  return NextResponse.json(await listConsultations(supabase, options));
});
