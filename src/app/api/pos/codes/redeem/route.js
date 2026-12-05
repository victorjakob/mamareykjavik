// POST /api/pos/codes/redeem — take money off a gift card or company card.
// { id, kind: 'gift'|'company', card_id, amount, bill_id?, device_id? }
//
// `id` is the till's payment id. pos_redeem_card (POS repo, migration 011)
// does it in one locked transaction and does it once per id, so a retried
// request on a bad connection never spends twice.
import { createServerSupabase } from "@/util/supabase/server";
import { authorised, json, options } from "@/lib/customers/pos";

export const dynamic = "force-dynamic";
export const OPTIONS = options;

const WHY = {
  not_found: "That card could not be found",
  not_spendable: "That card cannot be spent",
  expired: "That card has expired",
  balance: "Not enough on the card",
  amount: "The amount is not right",
  kind: "That kind of card is not taken here",
};

export async function POST(request) {
  if (!authorised(request)) return json({ error: "Not authorised" }, { status: 401 });
  const b = await request.json().catch(() => ({}));
  const amount = Number(b?.amount);
  if (typeof b?.id !== "string" || !b.id || !["gift", "company"].includes(b?.kind) || typeof b?.card_id !== "string" || !Number.isInteger(amount) || amount <= 0) {
    return json({ error: "Please check the request" }, { status: 400 });
  }
  try {
    const { data, error } = await createServerSupabase().rpc("pos_redeem_card", {
      p_id: b.id,
      p_kind: b.kind,
      p_card: b.card_id,
      p_amount: amount,
      p_bill: typeof b.bill_id === "string" ? b.bill_id : null,
      p_device: typeof b.device_id === "string" ? b.device_id : null,
    });
    if (error) throw error;
    if (!data?.ok) {
      return json({ ok: false, error: WHY[data?.error] ?? "Could not take it off the card", balance: data?.balance ?? null }, { status: 409 });
    }
    return json({ ok: true, balance: data.balance });
  } catch (err) {
    console.error("pos redeem failed", err?.message ?? err);
    return json({ error: "Could not take it off the card" }, { status: 500 });
  }
}
