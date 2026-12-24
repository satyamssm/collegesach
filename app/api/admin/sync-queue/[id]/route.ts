import { NextResponse } from "next/server";
import { isAdminRequestAuthorized } from "@/lib/adminAuth";
import {
  createServerSupabaseClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/server";

type RouteParams = Promise<{ id: string }>;

function toOptionalInt(val: unknown): number | null | undefined {
  if (val === undefined) return undefined;
  if (val === null || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) ? Math.round(num) : undefined;
}

function toOptionalFloat(val: unknown): number | null | undefined {
  if (val === undefined) return undefined;
  if (val === null || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : undefined;
}

function toOptionalString(val: unknown): string | undefined {
  if (typeof val !== "string") return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function buildProgramPatch(
  source: Record<string, unknown>,
  fallbackSourceUrl: string,
  nowIso: string
): Record<string, unknown> {
  const patch: Record<string, unknown> = {
    source_url: toOptionalString(source.source_url) ?? fallbackSourceUrl,
    verified_at: nowIso,
  };

  const intFields = [
    "tuition_annual",
    "hostel_annual",
    "mess_annual",
    "transport_annual",
    "one_time_charges",
  ] as const;

  for (const field of intFields) {
    const parsed = toOptionalInt(source[field]);
    if (parsed !== undefined) patch[field] = parsed;
  }

  const floatFields = [
    "median_ctc",
    "average_ctc",
    "highest_ctc",
    "placement_rate",
  ] as const;

  for (const field of floatFields) {
    const parsed = toOptionalFloat(source[field]);
    if (parsed !== undefined) patch[field] = parsed;
  }

  const stringFields = [
    "eligibility",
    "reporting_year",
    "denominator_note",
  ] as const;

  for (const field of stringFields) {
    const parsed = toOptionalString(source[field]);
    if (parsed !== undefined) patch[field] = parsed;
  }

  return patch;
}

export async function POST(
  request: Request,
  { params }: { params: RouteParams }
) {
  if (!isAdminRequestAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Supabase server credentials are not configured." },
      { status: 503 }
    );
  }

  const { id } = await params;

  let body: { action?: unknown };
  try {
    body = (await request.json()) as { action?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (body.action !== "approve" && body.action !== "reject") {
    return NextResponse.json(
      { error: 'action must be "approve" or "reject".' },
      { status: 400 }
    );
  }

  const supabase = createServerSupabaseClient();

  const { data: queueItem, error: fetchError } = await supabase
    .from("sync_queue")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json(
      { error: `Failed to load sync_queue item: ${fetchError.message}` },
      { status: 500 }
    );
  }

  if (!queueItem) {
    return NextResponse.json(
      { error: "Sync queue item not found." },
      { status: 404 }
    );
  }

  if (queueItem.status !== "pending") {
    return NextResponse.json(
      { error: `Sync queue item is already ${queueItem.status}.` },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();

  if (body.action === "reject") {
    const { error: rejectError } = await supabase
      .from("sync_queue")
      .update({ status: "rejected", reviewed_at: nowIso })
      .eq("id", id);

    if (rejectError) {
      return NextResponse.json(
        { error: `Failed to reject item: ${rejectError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, status: "rejected" });
  }

  // Approve & Apply
  const payload = (
    typeof queueItem.proposed_payload === "object" &&
    queueItem.proposed_payload !== null &&
    !Array.isArray(queueItem.proposed_payload)
      ? queueItem.proposed_payload
      : {}
  ) as Record<string, unknown>;

  // 1. Apply university-level updates & stamp Verified + last_verified_at
  const universityUpdate: Record<string, unknown> = {
    data_confidence: "Verified",
    last_verified_at: nowIso,
  };

  const nextOfficialUrl = toOptionalString(payload.official_url);
  if (nextOfficialUrl) universityUpdate.official_url = nextOfficialUrl;

  const nextSourceType = toOptionalString(payload.source_type);
  if (nextSourceType) universityUpdate.source_type = nextSourceType;

  const nextSummary = toOptionalString(payload.reality_check_summary);
  if (nextSummary) universityUpdate.reality_check_summary = nextSummary;

  const { error: uniUpdateError } = await supabase
    .from("universities")
    .update(universityUpdate)
    .eq("id", queueItem.university_id);

  if (uniUpdateError) {
    return NextResponse.json(
      { error: `Failed to update university: ${uniUpdateError.message}` },
      { status: 500 }
    );
  }

  // 2. Apply program-level fee/placement updates if present
  const programUpdates: Record<string, unknown>[] = [];
  if (Array.isArray(payload.programs)) {
    for (const item of payload.programs) {
      if (typeof item === "object" && item !== null && !Array.isArray(item)) {
        programUpdates.push(item as Record<string, unknown>);
      }
    }
  } else if (
    toOptionalString(payload.program_code) ||
    toOptionalString(payload.program_id) ||
    toOptionalString(payload.university_program_id)
  ) {
    programUpdates.push(payload);
  }

  for (const item of programUpdates) {
    const patch = buildProgramPatch(item, queueItem.source_url, nowIso);
    const uniProgramId = toOptionalString(item.university_program_id);

    if (uniProgramId) {
      const { error: upErr } = await supabase
        .from("university_programs")
        .update(patch)
        .eq("id", uniProgramId)
        .eq("university_id", queueItem.university_id);

      if (upErr) {
        return NextResponse.json(
          { error: `Failed to update university_programs: ${upErr.message}` },
          { status: 500 }
        );
      }
      continue;
    }

    let programId = toOptionalString(item.program_id);
    const programCode = toOptionalString(item.program_code);

    if (!programId && programCode) {
      const { data: progRow, error: progErr } = await supabase
        .from("programs")
        .select("id")
        .ilike("code", programCode)
        .maybeSingle();

      if (progErr) {
        return NextResponse.json(
          { error: `Failed to look up program ${programCode}: ${progErr.message}` },
          { status: 500 }
        );
      }

      if (!progRow) {
        return NextResponse.json(
          { error: `Program code "${programCode}" was not found.` },
          { status: 400 }
        );
      }
      programId = progRow.id;
    }

    if (programId) {
      const { error: upsertErr } = await supabase
        .from("university_programs")
        .upsert(
          {
            university_id: queueItem.university_id,
            program_id: programId,
            ...patch,
          },
          { onConflict: "university_id,program_id" }
        );

      if (upsertErr) {
        return NextResponse.json(
          {
            error: `Failed to upsert university_programs: ${upsertErr.message}`,
          },
          { status: 500 }
        );
      }
    }
  }

  // 3. Mark queue item approved
  const { error: approveError } = await supabase
    .from("sync_queue")
    .update({ status: "approved", reviewed_at: nowIso })
    .eq("id", id);

  if (approveError) {
    return NextResponse.json(
      { error: `Failed to mark queue item approved: ${approveError.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, status: "approved" });
}
