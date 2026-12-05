// POST /api/pos/codes/redeem-meals — take meals off a meal card.
// { id, card_id, meals, amount, bill_id?, device_id? }
//
// `id` is the till's payment id; `amount` is the dishes' price, booked like a
// gift card payment (Victor, 5 Dec). pos_redeem_meals (POS repo, migration
// 012) does it once per id, with the card locked.
import { createServerSupabase } from "@/util/supabase/server";
import { authorised, json, options } from "@/lib/customers/pos";

export const dynamic = "force-dynamic";
export const OPTIONS = options;

const WHY = {
  not_found: "That meal card could not be found",
  not_spendable: "That meal card cannot be used",
  expired: "That meal card is not valid today",
  balance: "Not enough meals on the card",
  amount: "The meals or the amount are not right",
};

export async function POST(request) {
  if (!authorised(request)) return json({ error: "Not authorised" }, { status: 401 });
  const b = await request.json().catch(() => ({}));
  const meals = Number(b?.meals);
  const amount = Number(b?.amount);
  if (typeof b?.id !== "string" || !b.id || typeof b?.card_id !== "string" || !Number.isInteger(meals) || meals <= 0 || !Number.isInteger(amount) || amount <= 0) {
    return json({ error: "Please check the request" }, { status: 400 });
  }
  try {
    const { data, error } = await createServerSupabase().rpc("pos_redeem_meals", {
      p_id: b.id,
      p_card: b.card_id,
      p_meals: meals,
      p_amount: amount,
      p_bill: typeof b.bill_id === "string" ? b.bill_id : null,
      p_device: typeof b.device_id === "string" ? b.device_id : null,
    });
    if (error) throw error;
    if (!data?.ok) return json({ ok: false, error: WHY[data?.error] ?? "Could not use the meal card", meals: data?.meals ?? null }, { status: 409 });
    return json({ ok: true, meals: data.meals });
  } catch (err) {
    console.error("pos redeem meals failed", err?.message ?? err);
    return json({ error: "Could not use the meal card" }, { status: 500 });
  }
}
