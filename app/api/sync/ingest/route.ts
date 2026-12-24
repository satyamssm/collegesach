import { NextResponse } from "next/server";
import { safeCompareSecret } from "@/lib/adminAuth";
import {
  createServerSupabaseClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/server";

interface IngestPayload {
  university_slug?: unknown;
  source_url?: unknown;
  fetched_hash?: unknown;
  proposed_payload?: unknown;
  diff_summary?: unknown;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const providedSecret = request.headers.get("x-sync-secret")?.trim();
  const expectedSecret = process.env.SYNC_INGEST_SECRET?.trim();

  if (!safeCompareSecret(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Supabase server credentials are not configured." },
      { status: 503 }
    );
  }

  let body: IngestPayload;
  try {
    body = (await request.json()) as IngestPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const universitySlug =
    typeof body.university_slug === "string" ? body.university_slug.trim() : "";
  const sourceUrl =
    typeof body.source_url === "string" ? body.source_url.trim() : "";
  const fetchedHash =
    typeof body.fetched_hash === "string" ? body.fetched_hash.trim() : "";
  const diffSummary =
    typeof body.diff_summary === "string" ? body.diff_summary.trim() : "";

  if (!universitySlug) {
    return NextResponse.json(
      { error: "university_slug is required." },
      { status: 400 }
    );
  }
  if (!sourceUrl || !isValidHttpUrl(sourceUrl)) {
    return NextResponse.json(
      { error: "A valid http(s) source_url is required." },
      { status: 400 }
    );
  }
  if (!fetchedHash) {
    return NextResponse.json(
      { error: "fetched_hash is required." },
      { status: 400 }
    );
  }
  if (!isPlainObject(body.proposed_payload)) {
    return NextResponse.json(
      { error: "proposed_payload must be a JSON object." },
      { status: 400 }
    );
  }
  if (!diffSummary) {
    return NextResponse.json(
      { error: "diff_summary is required." },
      { status: 400 }
    );
  }

  const supabase = createServerSupabaseClient();

  const { data: university, error: uniError } = await supabase
    .from("universities")
    .select("id, slug, name")
    .eq("slug", universitySlug)
    .maybeSingle();

  if (uniError) {
    return NextResponse.json(
      { error: `Failed to look up university: ${uniError.message}` },
      { status: 500 }
    );
  }

  if (!university) {
    return NextResponse.json(
      { error: `No university found with slug "${universitySlug}".` },
      { status: 404 }
    );
  }

  const { data: inserted, error: insertError } = await supabase
    .from("sync_queue")
    .insert({
      university_id: university.id,
      source_url: sourceUrl,
      fetched_hash: fetchedHash,
      proposed_payload: body.proposed_payload,
      diff_summary: diffSummary,
      status: "pending",
    })
    .select(
      "id, university_id, source_url, fetched_hash, proposed_payload, diff_summary, status, fetched_at"
    )
    .single();

  if (insertError) {
    return NextResponse.json(
      { error: `Failed to enqueue sync item: ${insertError.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, item: inserted }, { status: 201 });
}
