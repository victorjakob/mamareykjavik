// QR codes on cards (Victor, 5 Dec 2026): a card's own page link, as a PNG
// from /api/cards/qr, which the till's Gift / code field scans.

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://mama.is";
const KINDS = { "gift-card": "gift", "custom-card": "custom", "meal-card": "meal", "tribe-card": "tribe" };

/**
 * Gift cards show their QR only once the new till takes them. Until the
 * cut-over (January 2027) gift cards are spent in Dineout, and the purchase
 * email says so. Flip this at cut-over, with that email's Dineout wording.
 */
export const GIFT_CARD_QR = false;

/** The QR image for a card link like https://mama.is/custom-card/<token>, or null. */
export function cardQrSrc(cardUrl) {
  const m = String(cardUrl ?? "").match(/\/(gift-card|custom-card|meal-card|tribe-card)\/([0-9a-f-]{36})/i);
  return m ? `${SITE}/api/cards/qr/${KINDS[m[1]]}/${m[2].toLowerCase()}.png` : null;
}

/** The same, from a card kind and token. */
export const cardQrFor = (kind, token) =>
  token ? `${SITE}/api/cards/qr/${kind}/${String(token).toLowerCase()}.png` : null;
