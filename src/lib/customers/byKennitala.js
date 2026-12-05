// Find or create a customer by kennitala, cheapest first.
//
//   1. `customers` (free). A merged row is followed to its survivor.
//   2. A name typed at the till after a not-found: saved with the kennitala,
//      no registry call (staff already saw it is not there).
//   3. Já Gagnatorg (paid), when JA_API_KEY is set: companies through the
//      Companies Register, people through the National Register if the key
//      includes it. A miss is not looked up again within MISS_TTL_DAYS.
//      A hit creates the customer, so it is never paid for twice.
//
// Every paid call is written to `customer_registry_lookups` (when, outcome,
// no payload) so the cost can be counted, even when saving the customer it
// found then fails.
import { TILL_SELECT, digitsOf, isCompanyKennitala, isValidKennitala, toTillRow } from "./shared.js";

export const MISS_TTL_DAYS = 30;

async function findLocal(supabase, kt) {
  const { data, error } = await supabase.from("customers").select(TILL_SELECT).eq("kennitala", kt).maybeSingle();
  if (error) throw error;
  let row = data;
  for (let i = 0; row?.merged_into && i < 5; i++) {
    const next = await supabase.from("customers").select(TILL_SELECT).eq("id", row.merged_into).maybeSingle();
    if (next.error) throw next.error;
    row = next.data;
  }
  return row ?? null;
}

/** Insert, or take the row a concurrent request just made with this kennitala. */
async function createWithKennitala(supabase, kt, fields) {
  const { data, error } = await supabase
    .from("customers")
    .insert({ kennitala: kt, kind: isCompanyKennitala(kt) ? "company" : "person", ...fields })
    .select(TILL_SELECT)
    .single();
  if (!error) return data;
  if (error.code === "23505") return findLocal(supabase, kt);
  throw error;
}

/**
 * Resolves to { status, customer? } where status is
 *   local | created | manual   with customer (till-safe fields only)
 *   invalid | company | registry-off | recent-miss | miss | error   without.
 */
export async function findOrCreateByKennitala({ supabase, provider, kennitala, name }) {
  const kt = digitsOf(kennitala);
  if (!isValidKennitala(kt)) return { status: "invalid" };

  const local = await findLocal(supabase, kt);
  if (local) return { status: "local", customer: toTillRow(local) };

  const typed = typeof name === "string" ? name.trim().slice(0, 120) : "";
  if (typed.length >= 2) {
    const row = await createWithKennitala(supabase, kt, { name: typed, created_from: "pos" });
    return { status: "manual", customer: toTillRow(row) };
  }

  // Companies go to Já's Companies Register; people to the National Register
  // when this key includes it. If the key is missing, or people are not on
  // the plan, staff type the name and the customer is saved for next time.
  const kind = isCompanyKennitala(kt) ? "company" : "person";
  if (!provider) return { status: kind === "company" ? "company" : "registry-off" };

  const since = new Date(Date.now() - MISS_TTL_DAYS * 86400_000).toISOString();
  const recent = await supabase
    .from("customer_registry_lookups")
    .select("id")
    .eq("kennitala", kt)
    .eq("outcome", "miss")
    .gte("looked_up_at", since)
    .limit(1);
  if (recent.error) throw recent.error;
  if (recent.data?.length) return { status: "recent-miss" };

  const answer = await provider.lookup(kt, { kind });
  if (answer.status === "unavailable") return { status: kind === "company" ? "company" : "registry-off" };
  // The lookup is paid for the moment Já answers, whether or not the customer
  // then saves. So a failed save is held until the lookup is logged: a hit
  // with no customer_id in the log is a lookup that was paid for and lost.
  // (5 Dec 2026: a database check refused every save, and nothing was logged.)
  let created = null;
  let saveError = null;
  if (answer.status === "hit") {
    try {
      created = await createWithKennitala(supabase, kt, {
        name: answer.person.name,
        address: answer.person.address ?? null,
        postal_code: answer.person.postalCode ?? null,
        town: answer.person.town ?? null,
        created_from: "ja-lookup",
      });
    } catch (err) {
      saveError = err;
    }
  }
  const log = await supabase.from("customer_registry_lookups").insert({
    kennitala: kt,
    provider: provider.name,
    outcome: answer.status,
    http_status: answer.http ?? null,
    customer_id: created?.id ?? null,
  });
  if (log.error) console.error("registry lookup not logged", log.error);
  if (saveError) throw saveError;

  if (created) return { status: "created", customer: toTillRow(created) };
  return { status: answer.status === "miss" ? "miss" : "error" };
}
