// POST /api/pos/codes/refund — give a refund back onto the card that paid.
// { id, of, amount, meals?, bill_id?, device_id? }
//
// `id` is the till's refund payment id, `of` the card payment it refunds
// from. pos_refund_card (POS repo, migration 013) does it once per id and
// never gives back more than that payment took.
import { createServerSupabase } from "@/util/supabase/server";
import { authorised, json, options } from "@/lib/customers/pos";

export const dynamic = "force-dynamic";
export const OPTIONS = options;

const WHY = {
  not_found: "That card payment could not be found",
  reversed: "That card payment was already undone",
  too_much: "That is more than was paid with the card",
  amount: "The amount is not right",
};

export async function POST(request) {
  if (!authorised(request)) return json({ error: "Not authorised" }, { status: 401 });
  const b = await request.json().catch(() => ({}));
  const amount = Number(b?.amount);
  const meals = b?.meals == null ? null : Number(b.meals);
  if (typeof b?.id !== "string" || !b.id || typeof b?.of !== "string" || !b.of || !Number.isInteger(amount) || amount <= 0 || (meals !== null && !Number.isInteger(meals))) {
    return json({ error: "Please check the request" }, { status: 400 });
  }
  try {
    const { data, error } = await createServerSupabase().rpc("pos_refund_card", {
      p_id: b.id,
      p_of: b.of,
      p_amount: amount,
      p_meals: meals,
      p_bill: typeof b.bill_id === "string" ? b.bill_id : null,
      p_device: typeof b.device_id === "string" ? b.device_id : null,
    });
    if (error) throw error;
    if (!data?.ok) return json({ ok: false, error: WHY[data?.error] ?? "Could not refund to the card", left: data?.left ?? null }, { status: 409 });
    return json({ ok: true, balance: data.balance });
  } catch (err) {
    console.error("pos card refund failed", err?.message ?? err);
    return json({ error: "Could not refund to the card" }, { status: 500 });
  }
}
