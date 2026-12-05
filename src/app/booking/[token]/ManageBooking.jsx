"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, CalendarPlus, Check, Clock, MapPin, MessageSquareText, Navigation, Phone, Users } from "lucide-react";
import { hoursRange } from "@/lib/openingTimes";
import { BookingFacts, downloadCalendar } from "@/app/restaurant/book/Confirmation";
import { Calendar, SlotGroup } from "@/app/restaurant/book/BookTableForm";
import { pillClass } from "@/app/restaurant/book/ui";

/**
 * A guest's own booking, opened from the link in their email.
 *
 * No account and no sign-in: the token in the URL is the whole key. So the
 * page shows one booking and offers what a guest actually wants: move it,
 * put it in their calendar, find the place, or call it off.
 *
 * Drawn like the booking journey and its confirmation (the same dark card,
 * calendar and time buttons), so it reads as one product from the first tap
 * to the email link.
 */

const EASE = [0.22, 1, 0.36, 1];
const PHONE_DISPLAY = "+354 766 6262";
const PHONE_HREF = "tel:+3547666262";
const MAPS_URL = "https://maps.google.com/?q=Mama+Reykjavik+Bankastr%C3%A6ti+2";
const EVENING_FROM = 17 * 60;

const COPY = {
  en: {
    loading: "Finding your booking…",
    notFoundTitle: "We could not find that booking",
    notFound: "The link may be old, or the booking may already be cancelled.",
    eyebrow: "Your booking",
    title: (n) => (n ? `Your table, ${n}` : "Your table at Mama"),
    status: { new: "Booked", confirmed: "Confirmed", seated: "Enjoyed", cancelled: "Cancelled", no_show: "Missed" },
    day: "Day",
    time: "Time",
    guests: "Guests",
    request: "You told us",
    reference: (r) => `Booking reference ${r} · only needed if you ring us`,
    change: "Change booking",
    addToCalendar: "Add to calendar",
    directions: "Directions",
    cancel: "Cancel booking",
    cancelAsk: "Cancel this booking?",
    cancelNote: "Your table will be released. This cannot be undone from here.",
    keep: "Keep my table",
    yesCancel: "Yes, cancel",
    cancelling: "Cancelling…",
    editTitle: "Change your booking",
    party: "How many of you?",
    date: "Which day?",
    timeQ: "What time?",
    lunch: "Lunch",
    evening: "Evening",
    noTimes: "Nothing free that day, sorry. Try another day.",
    closedDay: "We are closed that day.",
    save: "Save the change",
    saving: "Saving…",
    back: "Back",
    pickTime: "Choose a time to save",
    taken: "That time was just taken. Please choose another.",
    tooLarge: (n) => `For more than ${n}, please ring us on ${PHONE_DISPLAY}.`,
    closed: "We are not open then.",
    failed: `Something went wrong. Please ring us on ${PHONE_DISPLAY}.`,
    saved: "Changed. Your table is held for the new time.",
    cancelledTitle: "Booking cancelled",
    cancelledBody: "Your table has been released. We hope to see you another time.",
    seated: "You have already dined with us. Thank you for coming.",
    pastNote: "This booking can no longer be changed online.",
    bookAgain: "Book another table",
    backHome: "Back to the restaurant",
    people: (n) => (n === 1 ? "1 guest" : `${n} guests`),
    prevMonth: "Previous month",
    nextMonth: "Next month",
    closedShort: "closed",
  },
  is: {
    loading: "Sæki bókunina þína…",
    notFoundTitle: "Við fundum ekki þessa bókun",
    notFound: "Hlekkurinn gæti verið gamall, eða bókunin þegar afbókuð.",
    eyebrow: "Bókunin þín",
    title: (n) => (n ? `Borðið þitt, ${n}` : "Borðið þitt á Mama"),
    status: { new: "Bókað", confirmed: "Staðfest", seated: "Lokið", cancelled: "Afbókað", no_show: "Mætti ekki" },
    day: "Dagur",
    time: "Tími",
    guests: "Gestir",
    request: "Þú sagðir okkur",
    reference: (r) => `Bókunarnúmer ${r} · aðeins ef þú hringir`,
    change: "Breyta bókun",
    addToCalendar: "Bæta í dagatal",
    directions: "Leiðarlýsing",
    cancel: "Afbóka",
    cancelAsk: "Afbóka þessa bókun?",
    cancelNote: "Borðið losnar. Það er ekki hægt að afturkalla það héðan.",
    keep: "Halda borðinu",
    yesCancel: "Já, afbóka",
    cancelling: "Afbóka…",
    editTitle: "Breyta bókuninni",
    party: "Hvað eruð þið mörg?",
    date: "Hvaða dag?",
    timeQ: "Hvaða tími?",
    lunch: "Hádegi",
    evening: "Kvöld",
    noTimes: "Ekkert laust þann dag. Prófaðu annan dag.",
    closedDay: "Við erum lokuð þann dag.",
    save: "Vista breytinguna",
    saving: "Vista…",
    back: "Til baka",
    pickTime: "Veldu tíma til að vista",
    taken: "Einhver tók þennan tíma. Veldu annan.",
    tooLarge: (n) => `Fyrir fleiri en ${n} skaltu hringja í ${PHONE_DISPLAY}.`,
    closed: "Við erum ekki opin þá.",
    failed: `Eitthvað fór úrskeiðis. Hringdu í ${PHONE_DISPLAY}.`,
    saved: "Breytt. Borðið er þitt á nýja tímanum.",
    cancelledTitle: "Bókunin er afbókuð",
    cancelledBody: "Borðið hefur losnað. Vonumst til að sjá þig síðar.",
    seated: "Þú hefur þegar borðað hjá okkur. Takk fyrir komuna.",
    pastNote: "Það er ekki lengur hægt að breyta þessari bókun á netinu.",
    bookAgain: "Bóka annað borð",
    backHome: "Aftur á veitingastaðinn",
    people: (n) => (n === 1 ? "1 gestur" : `${n} gestir`),
    prevMonth: "Fyrri mánuður",
    nextMonth: "Næsti mánuður",
    closedShort: "lokað",
  },
};

const pad = (n) => String(n).padStart(2, "0");
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const minutesOf = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Half-width on a phone, so the labels must fit on one line at 390px.
const darkButton =
  "flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#2b1f15] px-3 text-[14px] font-medium text-[#f9f4ec] sm:gap-2.5 sm:px-7 sm:text-[15px] " +
  "transition-transform duration-200 hover:scale-[1.015] active:scale-[0.99] disabled:bg-[#2b1f15]/[0.08] disabled:text-[#2b1f15]/40 disabled:hover:scale-100";
const lightButton =
  "flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#2b1f15]/15 bg-white/60 px-3 text-[14px] text-[#2b1f15] sm:gap-2.5 sm:px-7 sm:text-[15px] " +
  "transition-colors duration-200 hover:border-[#2b1f15]/35";

function Eyebrow({ children }) {
  return (
    <div className="flex items-center justify-center gap-3">
      <div className="h-px w-10 bg-gradient-to-r from-transparent to-[#ff914d]/50" />
      <span className="text-xs uppercase tracking-[0.35em] text-[#ff914d]">{children}</span>
      <div className="h-px w-10 bg-gradient-to-l from-transparent to-[#ff914d]/50" />
    </div>
  );
}

function Notice({ tone = "plain", children }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-2xl px-5 py-3.5 text-center text-[15px] leading-relaxed ${
        tone === "error"
          ? "border border-[#c2410c]/25 bg-[#ff914d]/10 text-[#8a3a12]"
          : tone === "ok"
            ? "border border-[#2b1f15]/10 bg-white/70 text-[#2b1f15]"
            : "border border-[#2b1f15]/10 bg-white/60 text-[#2b1f15]/75"
      }`}
    >
      {children}
    </p>
  );
}

/** The cream page, clear of the fixed navbar and the logo that hangs below it. */
function Page({ children }) {
  return (
    <div data-navbar-theme="light" className="relative isolate overflow-x-clip bg-[#f9f4ec] text-[#2b1f15]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[480px] w-[110vw] max-w-[900px] -translate-x-1/2 rounded-full bg-[#ff914d]/[0.10] blur-[120px]"
      />
      <div className="mx-auto min-h-[100dvh] w-full max-w-[880px] px-6 pb-24 pt-36 lg:px-8 lg:pt-44">{children}</div>
    </div>
  );
}

const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: EASE, delay },
});

export default function ManageBooking({ token }) {
  const [booking, setBooking] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | notFound | cancelled
  const [editing, setEditing] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [party, setParty] = useState(2);
  const [slots, setSlots] = useState([]);
  const [slotState, setSlotState] = useState("loading"); // loading | idle | closed | tooLarge
  const [closedDates, setClosedDates] = useState([]);
  const [limit, setLimit] = useState(12);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { tone, text }

  const lang = booking?.language === "is" ? "is" : "en";
  const t = COPY[lang];
  const locale = lang === "is" ? "is-IS" : "en-GB";

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/restaurant/manage?token=${token}`);
        if (!res.ok) return setState("notFound");
        const { booking: b } = await res.json();
        setBooking(b);
        setState("ready");
      } catch {
        setState("notFound");
      }
    })();
  }, [token]);

  // The times on offer depend on the day and the number, so they follow both.
  useEffect(() => {
    if (!editing || !date) return;
    let live = true;
    (async () => {
      setSlotState("loading");
      try {
        const res = await fetch(`/api/restaurant/availability?date=${date}&party=${party}`);
        const data = await res.json();
        if (!live) return;
        if (data.onlinePartyLimit) setLimit(data.onlinePartyLimit);
        if (Array.isArray(data.closedDates)) setClosedDates(data.closedDates);
        const free = (data.slots ?? []).filter((s) => s.free);
        // Their own time stays on offer: moving the party size must not hide where they already are.
        const own = String(booking.booking_time).slice(0, 5);
        if (date === booking.booking_date && !free.some((s) => s.time === own) && party <= booking.party) {
          free.push({ time: own, free: true });
          free.sort((a, b) => a.time.localeCompare(b.time));
        }
        setSlots(free);
        setSlotState(data.tooLarge ? "tooLarge" : data.closed ? "closed" : "idle");
      } catch {
        if (!live) return;
        setSlots([]);
        setSlotState("idle");
      }
    })();
    return () => {
      live = false;
    };
  }, [editing, date, party, booking]);

  const startEditing = () => {
    setDate(booking.booking_date);
    setTime(String(booking.booking_time).slice(0, 5));
    setParty(booking.party);
    setMessage(null);
    setConfirmCancel(false);
    setEditing(true);
  };

  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/restaurant/manage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, date, time, party }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({
          tone: "error",
          text:
            data.error === "taken"
              ? t.taken
              : data.error === "tooLarge"
                ? t.tooLarge(data.onlinePartyLimit)
                : data.error === "closed"
                  ? t.closed
                  : t.failed,
        });
        return;
      }
      setBooking((b) => ({ ...b, ...data.booking }));
      setEditing(false);
      setMessage({ tone: "ok", text: t.saved });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setMessage({ tone: "error", text: t.failed });
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/restaurant/manage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, cancel: true }),
      });
      if (res.ok) {
        setState("cancelled");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else setMessage({ tone: "error", text: t.failed });
    } catch {
      setMessage({ tone: "error", text: t.failed });
    } finally {
      setBusy(false);
      setConfirmCancel(false);
    }
  };

  const longDate = useMemo(
    () => (iso) =>
      capital(
        new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(
          new Date(`${iso}T12:00:00`),
        ),
      ),
    [locale],
  );

  // ── Waiting, missing, cancelled ───────────────────────────────────────────
  if (state === "loading") {
    return (
      <Page>
        <div className="mx-auto max-w-md space-y-4 pt-10" aria-label={COPY.en.loading}>
          <div className="mx-auto h-4 w-32 animate-pulse rounded-full bg-[#2b1f15]/[0.07]" />
          <div className="mx-auto h-12 w-72 animate-pulse rounded-full bg-[#2b1f15]/[0.07]" />
          <div className="h-48 animate-pulse rounded-[28px] bg-[#2b1f15]/[0.07]" />
        </div>
      </Page>
    );
  }

  if (state === "notFound" || state === "cancelled") {
    const gone = state === "cancelled";
    const tt = gone ? t : COPY.en;
    return (
      <Page>
        <motion.div {...rise()} className="mx-auto max-w-lg pt-6 text-center">
          <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-full border border-[#2b1f15]/12 bg-white/70 text-[#2b1f15]/60">
            {gone ? <Check className="h-7 w-7" strokeWidth={2} /> : <CalendarDays className="h-7 w-7" strokeWidth={1.5} />}
          </div>
          <h1
            className="font-cormorant font-light italic leading-[1.05] text-[#2b1f15]"
            style={{ fontSize: "clamp(2.3rem, 6vw, 3.4rem)" }}
          >
            {gone ? tt.cancelledTitle : tt.notFoundTitle}
          </h1>
          <p className="mx-auto mt-4 max-w-sm text-[15px] leading-relaxed text-[#2b1f15]/65">
            {gone ? tt.cancelledBody : tt.notFound}
          </p>
          <div className="mx-auto mt-9 flex max-w-sm flex-col gap-3">
            <Link href={lang === "is" ? "/is/restaurant/book" : "/restaurant/book"} className={darkButton}>
              {tt.bookAgain}
            </Link>
            <Link href={lang === "is" ? "/is/restaurant" : "/restaurant"} className="py-2 text-[15px] text-[#2b1f15]/60 hover:text-[#2b1f15]">
              {tt.backHome}
            </Link>
          </div>
        </motion.div>
      </Page>
    );
  }

  // ── The booking ───────────────────────────────────────────────────────────
  const bookedTime = String(booking.booking_time).slice(0, 5);
  const firstName = (booking.contact_name ?? "").trim().split(/\s+/)[0] ?? "";
  const over = ["cancelled", "seated", "no_show"].includes(booking.status);
  const past = booking.booking_date < todayIso();
  const changeable = !over && !past;
  const facts = [
    { icon: CalendarDays, label: t.day, value: longDate(booking.booking_date), wideOnPhone: true },
    { icon: Clock, label: t.time, value: bookedTime },
    { icon: Users, label: t.guests, value: t.people(booking.party) },
    ...(booking.request ? [{ icon: MessageSquareText, label: t.request, value: booking.request, wide: true }] : []),
  ];
  const statusLabel = t.status[booking.status] ?? t.status.new;
  const unchanged = date === booking.booking_date && time === bookedTime && party === booking.party;

  const lunch = slots.filter((s) => minutesOf(s.time) < EVENING_FROM);
  const evening = slots.filter((s) => minutesOf(s.time) >= EVENING_FROM);

  return (
    <Page>
      <motion.header {...rise()} className="text-center">
        <Eyebrow>{t.eyebrow}</Eyebrow>
        <h1
          className="mt-4 font-cormorant font-light italic leading-[1.05] text-[#2b1f15] text-balance"
          style={{ fontSize: "clamp(2.5rem, 7vw, 4rem)" }}
        >
          {editing ? t.editTitle : t.title(firstName)}
        </h1>
        {!editing ? (
          <span
            className={`mt-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12px] font-medium uppercase tracking-[0.16em] ${
              booking.status === "cancelled" || booking.status === "no_show"
                ? "bg-[#2b1f15]/[0.06] text-[#2b1f15]/55"
                : "bg-[#ff914d]/12 text-[#b4561c]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                booking.status === "cancelled" || booking.status === "no_show" ? "bg-[#2b1f15]/35" : "bg-[#ff914d]"
              }`}
            />
            {statusLabel}
          </span>
        ) : null}
      </motion.header>

      <AnimatePresence mode="wait" initial={false}>
        {!editing ? (
          <motion.div
            key="view"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            {message ? (
              <div className="mx-auto mt-8 max-w-lg">
                <Notice tone={message.tone}>{message.text}</Notice>
              </div>
            ) : null}

            <div className="mt-9 lg:mt-12">
              <BookingFacts facts={facts} faded={over} />
            </div>

            <p className="mt-6 text-center text-[13px] text-[#2b1f15]/45">{t.reference(booking.reference_id)}</p>

            {booking.status === "seated" ? (
              <div className="mx-auto mt-9 max-w-lg">
                <Notice>{t.seated}</Notice>
              </div>
            ) : over || past ? (
              <div className="mx-auto mt-9 max-w-lg">
                <Notice>{t.pastNote}</Notice>
              </div>
            ) : (
              <div className="mx-auto mt-9 max-w-[520px]">
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={startEditing} className={darkButton}>
                    {t.change}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCancel((v) => !v)}
                    aria-expanded={confirmCancel}
                    className={`flex h-14 items-center justify-center whitespace-nowrap rounded-full border px-3 text-[14px] transition-colors duration-200 sm:px-5 sm:text-[15px] ${
                      confirmCancel
                        ? "border-[#c2410c]/40 bg-[#c2410c]/[0.06] text-[#9a3412]"
                        : "border-[#2b1f15]/15 bg-white/60 text-[#2b1f15] hover:border-[#c2410c]/35 hover:text-[#9a3412]"
                    }`}
                  >
                    {t.cancel}
                  </button>
                </div>

                {/* Cancelling asks once, here on the page, not in a browser pop-up. */}
                <AnimatePresence initial={false}>
                  {confirmCancel ? (
                    <motion.div
                      key="ask"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: EASE }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 rounded-[24px] border border-[#2b1f15]/10 bg-white/80 px-6 py-6 text-center">
                        <p className="font-cormorant text-[1.7rem] italic leading-tight text-[#2b1f15]">{t.cancelAsk}</p>
                        <p className="mx-auto mt-2 max-w-xs text-[14px] leading-relaxed text-[#2b1f15]/60">{t.cancelNote}</p>
                        <div className="mt-5 grid grid-cols-2 gap-2.5">
                          <button type="button" onClick={() => setConfirmCancel(false)} className={lightButton}>
                            {t.keep}
                          </button>
                          <button
                            type="button"
                            onClick={cancel}
                            disabled={busy}
                            className="flex h-14 items-center justify-center rounded-full bg-[#b4441c] px-5 text-[15px] font-medium text-white transition-colors hover:bg-[#9a3412] disabled:opacity-50"
                          >
                            {busy ? t.cancelling : t.yesCancel}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      downloadCalendar({
                        date: booking.booking_date,
                        time: bookedTime,
                        reference: booking.reference_id,
                        party: booking.party,
                        language: lang,
                        minutes: booking.duration_minutes || 90,
                      })
                    }
                    className={lightButton}
                  >
                    <CalendarPlus className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px]" strokeWidth={1.75} />
                    {t.addToCalendar}
                  </button>
                  <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className={lightButton}>
                    <Navigation className="h-4 w-4 shrink-0 sm:h-[17px] sm:w-[17px]" strokeWidth={1.75} />
                    {t.directions}
                  </a>
                </div>
              </div>
            )}
          </motion.div>
        ) : (
          // ── Changing: the journey's own pieces, on one page ─────────────────
          <motion.div
            key="edit"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="mx-auto mt-10 max-w-[560px] space-y-10"
          >
            <section>
              <h2 className="mb-4 text-center font-cormorant text-[1.9rem] italic text-[#2b1f15]">{t.party}</h2>
              <div className="mx-auto grid max-w-[340px] grid-cols-4 gap-3">
                {Array.from({ length: limit }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setParty(n)}
                    aria-pressed={party === n}
                    aria-label={t.people(n)}
                    className={`aspect-square w-full rounded-full text-[19px] ${pillClass(party === n)}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-4 text-center font-cormorant text-[1.9rem] italic text-[#2b1f15]">{t.date}</h2>
              <Calendar
                value={date}
                onChange={(iso) => {
                  setDate(iso);
                  setTime("");
                }}
                locale={locale}
                labels={{ prev: t.prevMonth, next: t.nextMonth, closed: t.closedShort }}
                closed={closedDates}
              />
            </section>

            <section aria-live="polite">
              <h2 className="mb-4 text-center font-cormorant text-[1.9rem] italic text-[#2b1f15]">{t.timeQ}</h2>
              {slotState === "loading" ? (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4" aria-hidden>
                  {Array.from({ length: 8 }, (_, i) => (
                    <div key={i} className="h-[52px] animate-pulse rounded-full bg-[#2b1f15]/[0.06]" />
                  ))}
                </div>
              ) : slotState === "tooLarge" ? (
                <Notice>{t.tooLarge(limit)}</Notice>
              ) : slotState === "closed" ? (
                <Notice>{t.closedDay}</Notice>
              ) : slots.length === 0 ? (
                <Notice>{t.noTimes}</Notice>
              ) : (
                <div className="space-y-7">
                  <SlotGroup label={t.lunch} slots={lunch} time={time} onPick={setTime} />
                  <SlotGroup label={t.evening} slots={evening} time={time} onPick={setTime} />
                </div>
              )}
            </section>

            {/* Kept in reach at the bottom of the screen while the guest scrolls. */}
            <div className="sticky bottom-0 -mx-6 border-t border-[#2b1f15]/[0.07] bg-[#f9f4ec]/92 px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 backdrop-blur lg:mx-0 lg:rounded-[24px] lg:border lg:px-5 lg:pb-5">
              {message ? (
                <div className="mb-3">
                  <Notice tone={message.tone}>{message.text}</Notice>
                </div>
              ) : null}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setMessage(null);
                  }}
                  className={`${lightButton} shrink-0`}
                >
                  {t.back}
                </button>
                <button
                  type="button"
                  onClick={save}
                  disabled={busy || !time || unchanged}
                  className="h-14 flex-1 rounded-full bg-[#ff914d] text-[15px] font-semibold tracking-wide text-[#1a1410] shadow-[0_14px_30px_-14px_rgba(255,145,77,0.9)] transition-all duration-200 hover:brightness-105 active:scale-[0.99] disabled:bg-[#2b1f15]/[0.08] disabled:text-[#2b1f15]/40 disabled:shadow-none"
                >
                  {busy ? t.saving : !time ? t.pickTime : t.save}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!editing ? (
        <motion.ul
          {...rise(0.3)}
          className="mt-14 flex flex-col items-center gap-2.5 border-t border-[#2b1f15]/10 pt-7 text-[13px] text-[#2b1f15]/55 sm:flex-row sm:justify-center sm:gap-7"
        >
          <li className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-[#ff914d]" strokeWidth={1.75} />
            Bankastræti 2, 101 Reykjavík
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
      ) : null}
    </Page>
  );
}
