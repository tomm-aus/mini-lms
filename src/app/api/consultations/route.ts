import { NextResponse } from "next/server";
import {
  createConsultationSchema,
  listConsultationsSchema,
} from "@/features/consultations/schemas";
import {
  createConsultation,
  listConsultations,
} from "@/features/consultations/server/consultations";
import { apiRoute } from "@/lib/api/api-route";
import { parseJson, parseQuery } from "@/lib/api/parse";
import { requirePermission } from "@/lib/auth/guards";

export const GET = apiRoute(async (request) => {
  const { supabase, user } = await requirePermission(
    "consultations.manage_own",
  );
  const options = parseQuery(request, listConsultationsSchema);
  // Filter explicitly: RLS lets a user who can read all see everyone's rows.
  const page = await listConsultations(supabase, {
    ...options,
    studentId: user.id,
  });
  return NextResponse.json(page);
});

export const POST = apiRoute(async (request) => {
  const { supabase } = await requirePermission("consultations.manage_own");
  const input = await parseJson(request, createConsultationSchema);
  const consultation = await createConsultation(supabase, input);
  return NextResponse.json({ data: consultation }, { status: 201 });
});
