// GET /api/cards/qr/{gift|custom|meal|tribe}/{token} — a PNG QR code of the
// card's own page link, which the till's Gift / code field scans (Victor,
// 5 Dec 2026). Used on the card pages and in the card emails (email apps do
// not show SVG).
//
// It only ever encodes a mama.is card link, never arbitrary text, and needs
// no database: the token is already in the link the card's holder has.
import QRCode from "qrcode";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://mama.is";
const PATHS = { gift: "gift-card", custom: "custom-card", meal: "meal-card", tribe: "tribe-card" };
const TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_req, { params }) {
  const { kind, token: raw } = await params;
  const token = String(raw ?? "").replace(/\.png$/i, "");
  if (!PATHS[kind] || !TOKEN.test(token)) return new Response("Not found", { status: 404 });
  const png = await QRCode.toBuffer(`${SITE}/${PATHS[kind]}/${token.toLowerCase()}`, {
    type: "png",
    width: 480,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#2c1810", light: "#ffffff" },
  });
  return new Response(png, {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
