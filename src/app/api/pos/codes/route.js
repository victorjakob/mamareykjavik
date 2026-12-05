// GET /api/pos/codes?code=… — what a code typed or scanned at the till is.
// See src/lib/pos/codes.js. Behind the till's own key, like every /api/pos route.
import { createServerSupabase } from "@/util/supabase/server";
import { authorised, json, options } from "@/lib/customers/pos";
import { lookUpCode } from "@/lib/pos/codes";

export const dynamic = "force-dynamic";
export const OPTIONS = options;

export async function GET(request) {
  if (!authorised(request)) return json({ error: "Not authorised" }, { status: 401 });
  const code = new URL(request.url).searchParams.get("code") ?? "";
  if (code.length > 300) return json({ error: "That is not a code" }, { status: 400 });
  try {
    const card = await lookUpCode(createServerSupabase(), code);
    return json({ ok: true, card });
  } catch (err) {
    console.error("pos code lookup failed", err?.message ?? err);
    return json({ error: "Could not look that up" }, { status: 500 });
  }
}
