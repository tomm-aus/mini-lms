import { NextResponse } from "next/server";
import { updateConsultationSchema } from "@/features/consultations/schemas";
import { updateConsultation } from "@/features/consultations/server/consultations";
import { apiRoute } from "@/lib/api/api-route";
import { parseJson } from "@/lib/api/parse";
import { requirePermission } from "@/lib/auth/guards";
import { Permission } from "@/lib/auth/permissions";

type Context = RouteContext<"/api/consultations/[id]">;

/** Cancelling is a status change, not a DELETE, because the record is kept. */
export const PATCH = apiRoute<Context>(async (request, { params }) => {
  const { supabase } = await requirePermission(
    Permission.ManageOwnConsultations,
  );
  const { id } = await params;
  const input = await parseJson(request, updateConsultationSchema);
  const consultation = await updateConsultation(supabase, id, input);
  return NextResponse.json({ data: consultation });
});
