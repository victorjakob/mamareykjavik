"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarDays, CalendarPlus, Check, Clock, MapPin, MessageSquareText, Navigation, Phone, Users } from "lucide-react";
import { hoursRange } from "@/lib/openingTimes";

/**
 * "You are booked": the screen after a table is taken on mama.is.
 *
 * Its own page, not the inside of the booking panel: on a phone it takes the
 * whole screen, on a computer the whole width under the navbar. It leads with
 * what the guest cares about (the day, the time, how many) in large plain
 * type, and keeps the reference small, since it is only needed if they ring.
 */

const EASE = [0.22, 1, 0.36, 1];
const PHONE_DISPLAY = "+354 766 6262";
const PHONE_HREF = "tel:+3547666262";
const ADDRESS = "Bankastræti 2, 101 Reykjavík";
const MAPS_URL = "https://maps.google.com/?q=Mama+Reykjavik+Bankastr%C3%A6ti+2";
// How long a table is held; the calendar entry uses it for the end time.
const STAY_MINUTES = 90;

const COPY = {
  en: {
    eyebrow: "See you soon",
    title: (name) => (name ? `You're booked, ${name}.` : "You're booked."),
    day: "Day",
    time: "Time",
    guests: "Guests",
    request: "You told us",
    sentTo: (email) => `A confirmation is on its way to ${email}, with a link to change or cancel.`,
    noEmail: `If anything changes, ring us on ${PHONE_DISPLAY}.`,
    reference: "Booking reference",
    referenceHint: "only needed if you ring us",
    addToCalendar: "Add to calendar",
    directions: "Directions",
    seeMenu: "See the menu",
    backHome: "Back to the restaurant",
    calendarTitle: "Table at Mama Reykjavík",
    calendarNote: (ref, party) => `Table for ${party}. Booking reference ${ref}.`,
  },
  is: {
    eyebrow: "Sjáumst fljótlega",
    title: (name) => (name ? `Borðið er bókað, ${name}.` : "Borðið er bókað."),
    day: "Dagur",
    time: "Tími",
    guests: "Gestir",
    request: "Þú sagðir okkur",
    sentTo: (email) => `Staðfesting er á leiðinni á ${email}, með hlekk til að breyta eða afbóka.`,
    noEmail: `Ef eitthvað breytist, hringdu í ${PHONE_DISPLAY}.`,
    reference: "Bókunarnúmer",
    referenceHint: "aðeins ef þú hringir",
    addToCalendar: "Bæta í dagatal",
    directions: "Leiðarlýsing",
    seeMenu: "Skoða matseðil",
    backHome: "Aftur á veitingastaðinn",
    calendarTitle: "Borð á Mama Reykjavík",
    calendarNote: (ref, party) => `Borð fyrir ${party}. Bókunarnúmer ${ref}.`,
  },
};

const pad = (n) => String(n).padStart(2, "0");

/**
 * A one-event calendar file. Reykjavík is on UTC all year, so the booking's
 * own clock time is already UTC and no time zone is needed.
 */
export function downloadCalendar({ date, time, reference, party, language = "en", minutes = STAY_MINUTES }) {
  const t = COPY[language] ?? COPY.en;
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d, hh, mm));
  const end = new Date(start.getTime() + minutes * 60_000);
  const stamp = (x) =>
    `${x.getUTCFullYear()}${pad(x.getUTCMonth() + 1)}${pad(x.getUTCDate())}T${pad(x.getUTCHours())}${pad(x.getUTCMinutes())}00Z`;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mama Reykjavik//Booking//EN",
    "BEGIN:VEVENT",
    `UID:${reference}@mama.is`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${t.calendarTitle}`,
    `LOCATION:${ADDRESS.replace(/,/g, "\\,")}`,
    `DESCRIPTION:${t.calendarNote(reference, party).replace(/,/g, "\\,")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `mama-reykjavik-${date}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Day, time and guests: side by side on a computer, stacked on a phone.
 *
 * A light card on the cream page, not a dark one: near-black on cream was a
 * harder jump than anything else on the site. White paper, a fine warm edge
 * and a soft shadow lift it instead, and the orange stays for the icons.
 */
export function BookingFacts({ facts, faded = false }) {
  return (
    <div
      className={`relative overflow-hidden rounded-[28px] border border-[#2b1f15]/[0.08] bg-white/80 shadow-[0_1px_0_rgba(255,255,255,0.9)_inset,0_24px_60px_-28px_rgba(120,72,30,0.28)] backdrop-blur transition-opacity ${
        faded ? "opacity-55" : ""
      }`}
    >
      {/* A breath of orange in one corner, so the white is warm rather than clinical. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#ff914d]/[0.10] blur-[70px]"
      />
      {/* Every item drawn the same way and centred: icon, label, value. The
          hairlines between them are the grid's own 1px gaps. A `wide` item
          (the day on a phone, a note always) takes the whole row. */}
      <dl className="relative grid grid-cols-2 gap-px bg-[#2b1f15]/[0.07] lg:grid-cols-3">
        {facts.map(({ icon: Icon, label, value, wide, wideOnPhone }) => (
          <div
            key={label}
            className={`flex flex-col items-center bg-white/95 px-5 py-6 text-center lg:py-8 ${
              wide ? "col-span-2 lg:col-span-3" : wideOnPhone ? "col-span-2 lg:col-span-1" : ""
            }`}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ff914d]/[0.12] text-[#e0742f]">
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </span>
            <dt className="mt-3 text-[11px] uppercase tracking-[0.22em] text-[#2b1f15]/45">{label}</dt>
            <dd
              className={`mt-1.5 font-medium leading-snug text-[#2b1f15] ${
                wide ? "max-w-md text-[17px]" : "text-[19px] tabular-nums lg:text-[21px]"
              }`}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function Confirmation({ booking, language = "en", longDate, people, menuHref, homeHref }) {
  const t = COPY[language] ?? COPY.en;
  const firstName = (booking.name ?? "").trim().split(/\s+/)[0] ?? "";

  const facts = [
    { icon: CalendarDays, label: t.day, value: longDate(booking.date), wideOnPhone: true },
    { icon: Clock, label: t.time, value: booking.time },
    { icon: Users, label: t.guests, value: people(booking.party) },
    ...(booking.request ? [{ icon: MessageSquareText, label: t.request, value: booking.request, wide: true }] : []),
  ];

  const rise = (delay) => ({
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, ease: EASE, delay },
  });

  return (
    // Below desktop: the whole screen, scrolling on its own (the booking page
    // holds the body still). From `lg`: a page section under the navbar.
    <div
      data-navbar-theme="light"
      className="fixed inset-0 z-[250] overflow-y-auto overscroll-contain bg-[#f9f4ec] text-[#2b1f15] lg:relative lg:inset-auto lg:z-auto lg:overflow-visible"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[110vw] max-w-[900px] -translate-x-1/2 rounded-full bg-[#ff914d]/[0.10] blur-[120px]"
      />

      <div
        className="relative mx-auto flex min-h-full w-full max-w-[880px] flex-col justify-center px-6 pt-[max(3.5rem,env(safe-area-inset-top))] lg:min-h-[100dvh] lg:px-8 lg:pb-24 lg:pt-44"
        style={{ paddingBottom: "max(2.5rem, env(safe-area-inset-bottom))" }}
      >
        {/* The check, landing. */}
        <motion.div
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.05 }}
          className="mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#ff914d] text-[#1a1410] shadow-[0_18px_40px_-14px_rgba(255,145,77,0.85)]"
        >
          <motion.span
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 16, delay: 0.25 }}
          >
            <Check className="h-8 w-8" strokeWidth={2.5} />
          </motion.span>
        </motion.div>

        <motion.div {...rise(0.15)} className="mt-7 text-center">
          <div className="flex items-center justify-center gap-3">
            <div className="h-px w-10 bg-gradient-to-r from-transparent to-[#ff914d]/50" />
            <span className="text-xs uppercase tracking-[0.35em] text-[#ff914d]">{t.eyebrow}</span>
            <div className="h-px w-10 bg-gradient-to-l from-transparent to-[#ff914d]/50" />
          </div>
          <h1
            className="mt-4 font-cormorant font-light italic leading-[1.05] text-[#2b1f15] text-balance"
            style={{ fontSize: "clamp(2.5rem, 7vw, 4.25rem)" }}
          >
            {t.title(firstName)}
          </h1>
        </motion.div>

        {/* The booking, in large plain type: what they will actually look back for. */}
        <motion.div {...rise(0.28)} className="mt-9 lg:mt-12">
          <BookingFacts facts={facts} />
        </motion.div>

        <motion.div {...rise(0.4)} className="mt-6 text-center">
          <p className="mx-auto max-w-md text-[15px] leading-relaxed text-[#2b1f15]/70">
            {booking.email ? t.sentTo(booking.email) : t.noEmail}
          </p>
          <p className="mt-3 text-[13px] text-[#2b1f15]/45">
            {t.reference} <span className="font-medium tracking-[0.06em] text-[#2b1f15]/70">{booking.reference}</span>
            <span className="mx-1.5" aria-hidden>
              ·
            </span>
            {t.referenceHint}
          </p>
        </motion.div>

        <motion.div {...rise(0.5)} className="mx-auto mt-9 grid w-full max-w-[520px] gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => downloadCalendar({ ...booking, language })}
            className="flex h-14 items-center justify-center gap-2.5 rounded-full bg-[#2b1f15] text-[15px] font-medium text-[#f9f4ec] transition-transform duration-200 hover:scale-[1.015] active:scale-[0.99]"
          >
            <CalendarPlus className="h-[18px] w-[18px]" strokeWidth={1.75} />
            {t.addToCalendar}
          </button>
          <a
            href={MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-14 items-center justify-center gap-2.5 rounded-full border border-[#2b1f15]/15 bg-white/60 text-[15px] text-[#2b1f15] transition-colors duration-200 hover:border-[#2b1f15]/35"
          >
            <Navigation className="h-[17px] w-[17px]" strokeWidth={1.75} />
            {t.directions}
          </a>
        </motion.div>

        <motion.div {...rise(0.58)} className="mt-5 flex items-center justify-center gap-6 text-[15px]">
          <Link href={menuHref} className="text-[#2b1f15] underline decoration-[#ff914d] decoration-1 underline-offset-4">
            {t.seeMenu}
          </Link>
          <Link href={homeHref} className="text-[#2b1f15]/60 hover:text-[#2b1f15]">
            {t.backHome}
          </Link>
        </motion.div>

        <motion.ul
          {...rise(0.66)}
          className="mt-12 flex flex-col items-center gap-2.5 border-t border-[#2b1f15]/10 pt-7 text-[13px] text-[#2b1f15]/55 sm:flex-row sm:justify-center sm:gap-7"
        >
          <li className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-[#ff914d]" strokeWidth={1.75} />
            {ADDRESS}
          </li>
          <li className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-[#ff914d]" strokeWidth={1.75} />
            {hoursRange()}
          </li>
          <li className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 text-[#ff914d]" strokeWidth={1.75} />
            <a href={PHONE_HREF} className="hover:text-[#2b1f15]">
              {PHONE_DISPLAY}
            </a>
          </li>
        </motion.ul>
      </div>
    </div>
  );
}
