// /api/admin/event-host-share — the share of an event's ticket money that goes
// back to its host. Admin only: hosts never see or change their own split.
//
//   GET                                   → { default_pct }
//   PUT { event_id, host_share_pct }      → { event_id, host_share_pct }
//       host_share_pct: 0–100, or null to use the default again.
//
// The default lives in owner_dashboard_config.event_host_share_pct (70). The
// Mama Manager finance chat reads both to report what Mama keeps from tickets.
import { NextResponse } from "next/server";
import { createServerSupabase } from "@/util/supabase/server";
import { requireAdminSession, jsonError } from "@/lib/api/session";

export const dynamic = "force-dynamic";

const FALLBACK_DEFAULT = 70;

export async function GET() {
  const session = await requireAdminSession();
  if (session instanceof NextResponse) return session;

  const { data, error } = await createServerSupabase()
    .from("owner_dashboard_config")
    .select("value")
    .eq("key", "event_host_share_pct")
    .maybeSingle();
  if (error) return jsonError(error);
  const v = Number(data?.value);
  return NextResponse.json({ default_pct: Number.isFinite(v) && v >= 0 && v <= 100 ? v : FALLBACK_DEFAULT });
}

export async function PUT(req) {
  const session = await requireAdminSession();
  if (session instanceof NextResponse) return session;

  const body = await req.json().catch(() => ({}));
  const eventId = Number(body.event_id);
  if (!Number.isInteger(eventId)) return jsonError("Invalid event", 400);

  let pct = null;
  if (body.host_share_pct !== null && body.host_share_pct !== undefined && body.host_share_pct !== "") {
    pct = Number(body.host_share_pct);
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) return jsonError("Host share must be between 0 and 100", 400);
    pct = Math.round(pct * 100) / 100;
  }

  const { data, error } = await createServerSupabase()
    .from("events")
    .update({ host_share_pct: pct })
    .eq("id", eventId)
    .select("id, host_share_pct")
    .maybeSingle();
  if (error) return jsonError(error);
  if (!data) return jsonError("Event not found", 404);
  return NextResponse.json({ event_id: data.id, host_share_pct: data.host_share_pct == null ? null : Number(data.host_share_pct) });
}
