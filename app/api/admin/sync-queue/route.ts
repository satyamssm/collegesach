import { NextResponse } from "next/server";
import { isAdminRequestAuthorized } from "@/lib/adminAuth";
import {
  createServerSupabaseClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/server";

export async function GET(request: Request) {
  if (!isAdminRequestAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({
      configured: false,
      items: [],
    });
  }

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("sync_queue")
    .select(
      `
      id,
      university_id,
      source_url,
      fetched_hash,
      proposed_payload,
      diff_summary,
      status,
      fetched_at,
      reviewed_at,
      universities (
        id,
        slug,
        name,
        official_url,
        data_confidence
      )
    `
    )
    .eq("status", "pending")
    .order("fetched_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: `Failed to load sync_queue: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    configured: true,
    items: data ?? [],
  });
}
