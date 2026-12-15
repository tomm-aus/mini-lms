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
import { Permission } from "@/lib/auth/permissions";

export const GET = apiRoute(async (request) => {
  const { supabase, user } = await requirePermission(
    Permission.ManageOwnConsultations,
  );
  const options = parseQuery(request, listConsultationsSchema);
  // Filter by student. RLS lets a user with read_all see the rows of all
  // students.
  const page = await listConsultations(supabase, {
    ...options,
    studentId: user.id,
  });
  return NextResponse.json(page);
});

export const POST = apiRoute(async (request) => {
  const { supabase } = await requirePermission(
    Permission.ManageOwnConsultations,
  );
  const input = await parseJson(request, createConsultationSchema);
  const consultation = await createConsultation(supabase, input);
  return NextResponse.json({ data: consultation }, { status: 201 });
});
