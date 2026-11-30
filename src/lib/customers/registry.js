// Já Gagnatorg national registers API (https://gagnatorg.ja.is/docs/skra/v1/).
//
// Used by the till's kennitala lookup (POST /api/pos/customers/by-kennitala).
// The same key already powers GET /api/pos/company. The key lives only in
// JA_API_KEY on the mama.is server (never in client-side or till code).
//
//   JA_API_KEY  sent as the Authorization header, raw, no "Bearer "
//
// lookup(kt, { kind }) resolves to one of:
//   { status: "hit", person: { name, address, postalCode, town } }
//   { status: "miss", http }         the register does not know the kennitala
//   { status: "unavailable", http }  this key has no access to that register
//   { status: "error", http }        the call failed; not cached as a miss

const JA_SKRA = "https://api.ja.is/skra/v1";

const pickNominative = (v) => {
  if (v == null) return null;
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "object") {
    const n = v.nominative ?? v.name ?? v.is;
    if (typeof n === "string" && n.trim()) return n.trim();
  }
  return null;
};

/** A person object from GET /v1/people/{kt}. */
export function personFromPayload(payload) {
  const p = payload?.person ?? payload?.data ?? payload?.result ?? payload;
  if (!p || typeof p !== "object") return null;
  const name = typeof p.name === "string" && p.name.trim() ? p.name.trim() : null;
  if (!name) return null;
  const addr = p.permanent_address ?? p.legal_address ?? p.address ?? null;
  const postal = addr?.postal_code ?? p.postal_code ?? p.postalCode;
  return {
    name,
    address: pickNominative(addr?.street) ?? (typeof addr === "string" ? addr : null),
    postalCode: postal != null ? String(postal) : null,
    town: pickNominative(addr?.town) ?? pickNominative(p.town) ?? pickNominative(p.city),
  };
}

/** A business object from GET /v1/businesses/{kt}. */
export function businessFromPayload(payload) {
  const b = payload?.business ?? payload?.data ?? payload?.result ?? payload;
  if (!b || typeof b !== "object") return null;
  const name = (typeof b.full_name === "string" && b.full_name.trim() && b.full_name.trim())
    || (typeof b.short_name === "string" && b.short_name.trim() && b.short_name.trim())
    || (typeof b.name === "string" && b.name.trim() && b.name.trim())
    || null;
  if (!name) return null;
  const addr = b.postal_address ?? b.legal_address ?? null;
  const postal = addr?.postal_code;
  return {
    name,
    address: pickNominative(addr?.street),
    postalCode: postal != null ? String(postal) : null,
    town: pickNominative(addr?.town),
  };
}

export function getRegistryProvider(env = process.env) {
  const key = env.JA_API_KEY;
  if (!key) return null;
  // A 401 on /people is remembered for this process, so we don't keep calling
  // a register this key has no access to (Victor signed up for companies).
  let peopleDenied = false;
  return {
    name: "ja-gagnatorg",
    async lookup(kt, opts = {}, fetchImpl = fetch) {
      const kind = opts.kind === "company" ? "company" : "person";
      if (kind === "person" && peopleDenied) return { status: "unavailable", http: 401 };
      const path = kind === "company" ? "businesses" : "people";
      try {
        const res = await fetchImpl(`${JA_SKRA}/${path}/${kt}`, {
          headers: { Authorization: key, Accept: "application/json" },
          cache: "no-store",
        });
        if (res.status === 404) return { status: "miss", http: 404 };
        if (res.status === 401 || res.status === 403) {
          if (kind === "person") peopleDenied = true;
          return { status: "unavailable", http: res.status };
        }
        if (!res.ok) return { status: "error", http: res.status };
        const body = await res.json().catch(() => null);
        const person = kind === "company" ? businessFromPayload(body) : personFromPayload(body);
        return person ? { status: "hit", person, http: res.status } : { status: "miss", http: res.status };
      } catch {
        return { status: "error", http: null };
      }
    },
  };
}
