import { NextResponse } from "next/server";
import { updateConsultationSchema } from "@/features/consultations/schemas";
import {
  getConsultation,
  updateConsultation,
} from "@/features/consultations/server/consultations";
import { readIfMatch } from "@/features/consultations/server/etag";
import { apiRoute } from "@/lib/api/api-route";
import { parseJson } from "@/lib/api/parse";
import { requirePermission } from "@/lib/auth/guards";
import { Permission } from "@/lib/auth/permissions";

type Context = RouteContext<"/api/v1/consultations/[id]">;

export const GET = apiRoute<Context>(async (_, { params }) => {
  const { supabase, user } = await requirePermission(
    Permission.ManageOwnConsultations,
  );
  const consultation = await getConsultation(supabase, {
    id: (await params).id,
    studentId: user.id,
  });
  return withEtag(consultation);
});

/**
 * Cancel is a status change, not a DELETE. The record stays in the database.
 */
export const PATCH = apiRoute<Context>(async (request, { params }) => {
  const { supabase, user } = await requirePermission(
    Permission.ManageOwnConsultations,
  );
  const version = readIfMatch(request);
  const input = await parseJson(request, updateConsultationSchema);
  const consultation = await updateConsultation(supabase, {
    id: (await params).id,
    studentId: user.id,
    version,
    changes: input,
  });
  return withEtag(consultation);
});

function withEtag(consultation: { etag: string }): NextResponse {
  return NextResponse.json(
    { data: consultation },
    { headers: { ETag: consultation.etag } },
  );
}
