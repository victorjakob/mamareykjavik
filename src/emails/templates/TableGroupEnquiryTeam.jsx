// TableGroupEnquiryTeam — tells the restaurant that a group too large to book
// online has written from the booking page.
//
// Nothing is booked and nothing is held. This email IS the enquiry: somebody
// at Mama reads it and writes back. Replying to it replies to the guest.

import BrandLayout, { BRAND } from "../_components/BrandLayout";
import BrandHeading from "../_components/BrandHeading";
import BrandText from "../_components/BrandText";
import BrandDataRow from "../_components/BrandDataRow";

const WHEN = { lunch: "Lunch", evening: "Evening", flexible: "Flexible" };

export default function TableGroupEnquiryTeam({
  name = "Guest",
  party = 16,
  date = null,
  when = "flexible",
  email = null,
  phone = null,
  message = null,
  language = "en",
} = {}) {
  const pretty = (() => {
    if (!date) return null;
    const d = new Date(`${date}T12:00:00`);
    if (Number.isNaN(d.getTime())) return date;
    return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  })();

  return (
    <BrandLayout
      preview={`Group of ${party}${pretty ? ` on ${pretty}` : ""} — ${name}`}
      eyebrow="Mama · Group enquiry"
    >
      <BrandHeading size="lg">
        A group of {party}
        {pretty ? `, ${pretty}` : ""}
      </BrandHeading>

      <BrandText>
        Sent from the booking page on mama.is, for a party larger than can be
        booked online.{" "}
        <strong style={{ color: BRAND.TEXT_DARK }}>Nothing is booked or held yet.</strong>{" "}
        {email ? "Reply to this email to answer them." : "They left no email, so ring them."}
      </BrandText>

      <BrandDataRow label="Name" value={name} />
      <BrandDataRow label="Guests" value={String(party)} />
      {pretty ? <BrandDataRow label="Day" value={pretty} /> : null}
      <BrandDataRow label="Time of day" value={WHEN[when] ?? WHEN.flexible} />
      {phone ? <BrandDataRow label="Phone" value={phone} /> : null}
      {email ? <BrandDataRow label="Email" value={email} /> : null}
      {message ? <BrandDataRow label="They wrote" value={message} /> : null}
      {language === "is" ? <BrandDataRow label="Language" value="Íslenska" /> : null}

      <BrandText tone="muted" style={{ marginTop: "18px", color: BRAND.TEXT_MUTED }}>
        Once agreed, take the booking at the till so it holds the room.
      </BrandText>
    </BrandLayout>
  );
}

// A string, as the other templates have. The sender composes the real one.
TableGroupEnquiryTeam.subject = "Group enquiry";

TableGroupEnquiryTeam.previewProps = {
  name: "Anna Kornelíusdóttir",
  party: 18,
  date: "2027-01-20",
  when: "evening",
  email: "anna@example.com",
  phone: "+354 896 1118",
  message: "A birthday dinner. Two of us are coeliac. Could we have one long table?",
  language: "is",
};
