// What a code typed or scanned at the till is (Victor, 5 Dec: one "Gift /
// code" field for every kind of code, and the till works out which).
//
// A code can be:
//   * a QR code or link to a card's own page on mama.is
//       /gift-card/<token>, /custom-card/<token>, /meal-card/<token>, /tribe-card/<token>
//   * that token on its own (a uuid)
//   * a gift card's printed code (gift_cards.dineout_code, eight characters)
//
// The till is told only what it needs: the kind, a label, the holder's first
// name, the balance and whether it can be spent. Never email, phone or the
// full name.

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const PAGES = { "gift-card": "gift", "custom-card": "company", "meal-card": "meal", "tribe-card": "tribe" };

/** { kind?, token? } from a link or a bare token, or { code } for a printed code. */
export function parseCode(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  const page = text.match(/(gift-card|custom-card|meal-card|tribe-card)\/([0-9a-f-]{36})/i);
  if (page) return { kind: PAGES[page[1].toLowerCase()], token: page[2].toLowerCase() };
  const uuid = text.match(UUID);
  if (uuid && uuid[0].length === text.replace(/\s/g, "").length) return { token: uuid[0].toLowerCase() };
  const code = text.replace(/[\s-]/g, "").toUpperCase();
  if (/^[A-Z0-9]{4,16}$/.test(code)) return { code };
  return null;
}

const firstName = (name) => (String(name ?? "").trim().split(/\s+/)[0] || null);

function giftCard(row) {
  const expired = row.expires_at && new Date(row.expires_at) < new Date();
  const balance = Math.max(0, Number(row.remaining_balance) || 0);
  const reason =
    row.status === "pending" ? "This gift card was never paid for"
    : row.status !== "paid" ? `This gift card is ${row.status}`
    : expired ? "This gift card has expired"
    : balance <= 0 ? "Nothing is left on this gift card"
    : null;
  return {
    kind: "gift",
    id: row.id,
    label: "Gift card",
    holder: firstName(row.recipient_name ?? row.buyer_name),
    balance,
    expires: row.expires_at ?? null,
    spendable: !reason,
    ...(reason ? { reason } : {}),
  };
}

function companyCard(row) {
  const expired = row.expiration_type === "date" && row.expiration_date && new Date(row.expiration_date) < new Date();
  const balance = Math.max(0, Number(row.remaining_balance) || 0);
  const reason =
    row.status !== "active" ? `This card is ${row.status}`
    : expired ? "This card has expired"
    : balance <= 0 ? "Nothing is left on this card"
    : null;
  return {
    kind: "company",
    id: row.id,
    label: [row.card_name || "Company card", row.company_person].filter(Boolean).join(" · "),
    holder: firstName(row.recipient_name),
    balance,
    expires: row.expiration_type === "date" ? row.expiration_date ?? null : null,
    spendable: !reason,
    ...(reason ? { reason } : {}),
  };
}

const GIFT = "id, status, remaining_balance, expires_at, recipient_name, buyer_name";
const COMPANY = "id, status, remaining_balance, expiration_type, expiration_date, card_name, company_person, recipient_name";

/** The card a code belongs to, as the till may see it, or null. */
export async function lookUpCode(supabase, raw) {
  const parsed = parseCode(raw);
  if (!parsed) return null;

  if (parsed.code) {
    const { data, error } = await supabase.from("gift_cards").select(GIFT).ilike("dineout_code", parsed.code).limit(1);
    if (error) throw error;
    return data?.[0] ? giftCard(data[0]) : null;
  }

  const tries = parsed.kind ? [parsed.kind] : ["gift", "company", "meal", "tribe"];
  for (const kind of tries) {
    if (kind === "gift") {
      const { data, error } = await supabase.from("gift_cards").select(GIFT).eq("access_token", parsed.token).maybeSingle();
      if (error) throw error;
      if (data) return giftCard(data);
    } else if (kind === "company") {
      const { data, error } = await supabase.from("custom_cards").select(COMPANY).eq("access_token", parsed.token).maybeSingle();
      if (error) throw error;
      if (data) return companyCard(data);
    } else {
      // Recognised, so the till can say what it is; spending them comes next.
      const table = kind === "meal" ? "meal_cards" : "tribe_cards";
      const { data, error } = await supabase.from(table).select("id").eq("access_token", parsed.token).maybeSingle();
      if (error) throw error;
      if (data) {
        return {
          kind,
          id: data.id,
          label: kind === "meal" ? "Meal card" : "Tribe card",
          holder: null,
          balance: 0,
          expires: null,
          spendable: false,
          reason: kind === "meal" ? "Meal cards are not taken at the till yet" : "Tribe cards are not taken at the till yet",
        };
      }
    }
  }
  return null;
}
