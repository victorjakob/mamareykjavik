// POST /api/admin/tribe-cards/refresh-wallets — send every Tribe card's
// wallet pass its current design (Victor, 5 Dec 2026: the QR code the till
// scans, pushed to every member's wallet).
//
//   Authorization: Bearer ${CRON_SECRET}
//   ?dry_run=1   count what would be sent, send nothing
//   ?card_id=…   only this one card (a test card too), to try it on one phone
//
// Apple: an APNs ping to each registered device, which then fetches the new
// pass from /api/wallet (so the pass code must be deployed first). Google:
// the loyalty object is PATCHed directly. Both are the functions a renewal
// already uses; a card never saved to a wallet is skipped by each.
import { NextResponse } from "next/server";
import { createServerSupabase } from "@/util/supabase/server";
import { pushTribeCardUpdate } from "@/lib/walletApns";
import { updateGoogleWalletObject } from "@/lib/googleWallet";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const authorised = (req) =>
  !!process.env.CRON_SECRET && req.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`;

export async function POST(request) {
  if (!authorised(request)) return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const dry = params.get("dry_run") === "1";
  const only = params.get("card_id");
  const supabase = createServerSupabase();

  let query = supabase
    .from("tribe_cards")
    .select("id, access_token, authentication_token, discount_percent, duration_type, expires_at, status, holder_name, metadata")
    .order("created_at");
  if (only) query = query.eq("id", only);
  const { data: cards, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Test cards (metadata.test) are skipped, unless asked for by id.
  const real = (cards ?? []).filter((c) => only || !c?.metadata?.test);
  const { data: regs } = await supabase.from("wallet_pass_registrations").select("serial_number");
  const appleSerials = new Set((regs ?? []).map((r) => r.serial_number));
  const onApple = real.filter((c) => appleSerials.has(`tribe-${c.id}`)).length;

  if (dry) {
    return NextResponse.json({ ok: true, dry_run: true, cards: real.length, apple_registered: onApple });
  }

  const result = { cards: real.length, apple: { cards: 0, devices: 0, succeeded: 0 }, google: { updated: 0, not_saved: 0, failed: 0 } };
  for (const card of real) {
    if (appleSerials.has(`tribe-${card.id}`)) {
      // An iPhone only downloads a pass whose updated_at moved since it last
      // asked, so touch the card first; nothing else on it changes.
      await supabase.from("tribe_cards").update({ updated_at: new Date().toISOString() }).eq("id", card.id);
      const r = await pushTribeCardUpdate(supabase, card.id).catch(() => null);
      result.apple.cards += 1;
      result.apple.devices += r?.attempted ?? 0;
      result.apple.succeeded += r?.succeeded ?? 0;
    }
    const g = await updateGoogleWalletObject(card);
    if (g.ok && g.status === 404) result.google.not_saved += 1;
    else if (g.ok) result.google.updated += 1;
    else if (g.error !== "google-wallet-not-configured") result.google.failed += 1;
  }
  return NextResponse.json({ ok: true, ...result });
}
