// TableBookingCancelled — sent to the guest when their table booking is
// cancelled from the link in their email.
//
// Short on purpose: it confirms the table is released, says which one, and
// offers the way back. One template, both languages.

import BrandLayout, { BRAND } from "../_components/BrandLayout";
import BrandHeading from "../_components/BrandHeading";
import BrandText from "../_components/BrandText";
import BrandDataRow from "../_components/BrandDataRow";
import BrandButton from "../_components/BrandButton";

const COPY = {
  en: {
    preview: (d, t) => `Your booking for ${d} at ${t} is cancelled`,
    eyebrow: "Mama · Restaurant",
    heading: (n) => `Your booking is cancelled, ${n}.`,
    intro: "We have released your table. This was the booking:",
    when: "When",
    people: "People",
    again: "Book another table",
    note: "Cancelled by mistake? Book again above, or ring us on +354 766 6262.",
    reference: (r) => `Booking reference ${r}`,
    people_n: (n) => (n === 1 ? "1 person" : `${n} people`),
  },
  is: {
    preview: (d, t) => `Bókunin þín ${d} kl. ${t} er afbókuð`,
    eyebrow: "Mama · Veitingastaður",
    heading: (n) => `Bókunin er afbókuð, ${n}.`,
    intro: "Borðið hefur losnað. Þetta var bókunin:",
    when: "Hvenær",
    people: "Fjöldi",
    again: "Bóka annað borð",
    note: "Afbókaðirðu fyrir mistök? Bókaðu aftur hér fyrir ofan, eða hringdu í +354 766 6262.",
    reference: (r) => `Bókunarnúmer ${r}`,
    people_n: (n) => (n === 1 ? "1 gestur" : `${n} gestir`),
  },
};

export default function TableBookingCancelled({
  name = "friend",
  date = "2027-01-20",
  time = "19:00",
  party = 2,
  reference = "MR-7K2Q",
  bookUrl = "https://mama.is/restaurant/book",
  language = "en",
} = {}) {
  const t = COPY[language] ?? COPY.en;
  const firstName = (name || "").split(" ")[0] || "friend";
  const pretty = (() => {
    const d = new Date(`${date}T12:00:00`);
    if (Number.isNaN(d.getTime())) return date;
    return d.toLocaleDateString(language === "is" ? "is-IS" : "en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  })();

  return (
    <BrandLayout preview={t.preview(pretty, time)} eyebrow={t.eyebrow}>
      <BrandHeading size="lg">{t.heading(firstName)}</BrandHeading>
      <BrandText>{t.intro}</BrandText>

      <BrandDataRow label={t.when} value={`${pretty} · ${time}`} />
      <BrandDataRow label={t.people} value={t.people_n(party)} />

      {bookUrl ? <BrandButton href={bookUrl}>{t.again}</BrandButton> : null}

      <BrandText tone="muted" style={{ marginTop: "18px", color: BRAND.TEXT_MUTED }}>
        {t.note}
      </BrandText>
      <BrandText
        tone="muted"
        align="center"
        style={{ marginTop: "22px", fontSize: "12px", color: BRAND.TEXT_MUTED }}
      >
        {t.reference(reference)}
      </BrandText>
    </BrandLayout>
  );
}

// A string, as the other templates have. The sender composes the real one.
TableBookingCancelled.subject = "Your booking at Mama is cancelled";

TableBookingCancelled.previewProps = {
  name: "Anna Kornelíusdóttir",
  date: "2027-01-20",
  time: "19:00",
  party: 4,
  reference: "MR-7K2Q",
  bookUrl: "https://mama.is/restaurant/book",
  language: "en",
};
