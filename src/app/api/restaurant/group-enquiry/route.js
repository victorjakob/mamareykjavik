// POST /api/restaurant/group-enquiry
//
// A party too large to book online writes to the restaurant instead. Nothing
// is booked and nothing is stored: the email to the team IS the enquiry, and
// replying to it replies to the guest. So, unlike a booking, a send that fails
// is reported to the guest, because otherwise their message is simply lost.
import { NextResponse } from "next/server";
import { createResend } from "@/lib/resend";
import { renderEmail } from "@/emails/render.server";
import { bookingOpen } from "@/lib/restaurant/open";

export const dynamic = "force-dynamic";

const FROM = "Mama Reykjavík <team@mama.is>";
const TEAM = process.env.RESTAURANT_TEAM_EMAIL || "team@mama.is";

const clean = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
// The message keeps its line breaks; everything else is one line.
const cleanText = (v, max) => String(v ?? "").replace(/\r/g, "").trim().slice(0, max);

export async function POST(request) {
  try {
    // Closed with the booking page, and for the same reason.
    if (!bookingOpen()) {
      return NextResponse.json({ error: "notOpenYet" }, { status: 503 });
    }

    const body = await request.json().catch(() => ({}));

    // A field no person sees or fills in. A bot that does gets a polite yes.
    if (clean(body.website, 200)) return NextResponse.json({ ok: true });

    const name = clean(body.name, 120);
    const email = clean(body.email, 200).toLowerCase();
    const phone = clean(body.phone, 40);
    const party = Number(body.party);
    const date = clean(body.date, 10);
    const when = ["lunch", "evening", "flexible"].includes(body.when) ? body.when : "flexible";
    const message = cleanText(body.message, 2000);
    const language = body.language === "is" ? "is" : "en";

    const problems = [];
    if (name.length < 2) problems.push("name");
    if (!Number.isInteger(party) || party < 2 || party > 500) problems.push("party");
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) problems.push("date");
    // One way to answer them, or there is no point in their writing.
    if (!email && !phone) problems.push("contact");
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) problems.push("email");
    if (problems.length) {
      return NextResponse.json({ error: "Please check these", fields: problems }, { status: 400 });
    }

    const { html, text } = await renderEmail("table-group-enquiry-team", {
      name,
      party,
      date: date || null,
      when,
      email: email || null,
      phone: phone || null,
      message: message || null,
      language,
    });

    const sent = await createResend().emails.send({
      from: FROM,
      to: [TEAM],
      ...(email ? { replyTo: email } : {}),
      subject: `Group enquiry — ${party} guests${date ? ` on ${date}` : ""} — ${name}`,
      html,
      text,
    });
    if (sent?.error) throw new Error(sent.error.message ?? "send failed");

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("group enquiry failed", err?.message ?? err);
    return NextResponse.json({ error: "Could not send the message" }, { status: 502 });
  }
}
