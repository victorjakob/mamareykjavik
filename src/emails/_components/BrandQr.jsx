// BrandQr — a card's QR code, which staff scan at the till (Victor, 5 Dec 2026).
// A PNG from /api/cards/qr: email apps do not show SVG.

import { Img, Section } from "@react-email/components";
import { BRAND } from "./BrandLayout";
import BrandText from "./BrandText";
import { cardQrSrc } from "../../lib/pos/cardQr";

export default function BrandQr({ cardUrl, caption = "Show this at the till" }) {
  const src = cardQrSrc(cardUrl);
  if (!src) return null;
  return (
    <Section style={{ textAlign: "center", margin: "22px 0 6px" }}>
      <Img
        src={src}
        width="168"
        height="168"
        alt="Card QR code"
        style={{ margin: "0 auto", borderRadius: "12px", border: `1px solid ${BRAND.HAIRLINE}`, padding: "8px", background: "#ffffff" }}
      />
      <BrandText tone="muted" align="center" style={{ margin: "8px 0 0", fontSize: "13px" }}>
        {caption}
      </BrandText>
    </Section>
  );
}
