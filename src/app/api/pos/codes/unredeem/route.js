// POST /api/pos/codes/unredeem — put a redemption back on its card: an undone
// payment or a refund. { id } is the till's payment id. Once per redemption.
import { createServerSupabase } from "@/util/supabase/server";
import { authorised, json, options } from "@/lib/customers/pos";

export const dynamic = "force-dynamic";
export const OPTIONS = options;

export async function POST(request) {
  if (!authorised(request)) return json({ error: "Not authorised" }, { status: 401 });
  const b = await request.json().catch(() => ({}));
  if (typeof b?.id !== "string" || !b.id) return json({ error: "Please check the request" }, { status: 400 });
  try {
    const { data, error } = await createServerSupabase().rpc("pos_unredeem_card", { p_id: b.id });
    if (error) throw error;
    if (!data?.ok) return json({ ok: false, error: "Nothing to put back" }, { status: 404 });
    return json({ ok: true, balance: data.balance ?? null });
  } catch (err) {
    console.error("pos unredeem failed", err?.message ?? err);
    return json({ error: "Could not put it back on the card" }, { status: 500 });
  }
}
