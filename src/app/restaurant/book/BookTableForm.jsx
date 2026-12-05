"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Phone,
  Users,
  X,
} from "lucide-react";
import { hoursRange } from "@/lib/openingTimes";
import { localizeHref } from "@/lib/i18n-routing";
import Confirmation from "./Confirmation";
import GroupEnquirySheet from "./GroupEnquirySheet";
import { Field, fieldBase, fieldClass, pillClass } from "./ui";

/**
 * Booking a table at Mama, on mama.is, as a short journey.
 *
 * One question to a screen, in the order a person actually decides: how many,
 * the day, a time, then who they are. Tapping an answer moves on; what has been
 * answered sits along the top as chips, and tapping one goes back to it.
 *
 * It is made for a phone first. There it takes the whole screen, over the
 * site's navbar, with its own back and close and the one button always at the
 * thumb. From `sm` up the very same journey sits in a panel on the cream page,
 * under the navbar.
 *
 * Colour says where you are: dark ink is "carry on", and orange is used once,
 * for the button that actually books.
 *
 * Nothing here is linked from the site yet. The Book a table button still goes
 * to Dineout until cut-over.
 */

const PHONE_DISPLAY = "+354 766 6262";
const PHONE_HREF = "tel:+3547666262";
const EASE = [0.22, 1, 0.36, 1];
// Lunch and evening share a menu; the split is only how guests think of a day.
const EVENING_FROM = 17 * 60;
const STEPS = 4;

const COPY = {
  en: {
    eyebrow: "Reservations",
    title: "Book a table",
    lede: "Bankastræti 2, in the heart of Reykjavík.",
    openDaily: (h) => `Open daily ${h}`,
    stepOf: (a, b) => `Step ${a} of ${b}`,
    stepGuests: "Guests",
    stepDay: "Day",
    stepTime: "Time",
    stepDetails: "Details",
    change: "Tap to change",
    party: "How many of you?",
    partySub: "We will find a table that fits.",
    date: "Which day?",
    dateSub: "Pick a day to see what is free.",
    time: "What time?",
    guest: "Who shall we put it under?",
    guestSub: "The last step.",
    name: "Name",
    email: "Email",
    phone: "Phone",
    request: "Anything we should know?",
    requestHint: "Allergies, a highchair, a birthday. Anything at all.",
    optional: "optional",
    next: "Continue",
    chooseTime: "Choose a time",
    book: "Book the table",
    booking: "Booking…",
    back: "Back",
    close: "Close",
    lunch: "Lunch",
    evening: "Evening",
    today: "Today",
    tomorrow: "Tomorrow",
    noTimes: "Nothing free that day, sorry.",
    anotherDay: "Choose another day",
    tooLarge: (n) =>
      `More than ${n} of you we plan together, so it cannot be booked here.`,
    larger: (n) => `More than ${n}?`,
    groupLink: "Send us a message",
    closed: "We are closed that day.",
    taken:
      "Someone took that table while you were typing. Please pick another time.",
    failed: `Something went wrong. Please ring us on ${PHONE_DISPLAY}.`,
    needContact: "An email or a phone number, so we can reach you.",
    contactNote:
      "An email or a phone number is enough. With an email you also get a link to change or cancel.",
    hintName: "Add your name to continue",
    hintContact: "Add an email or phone to continue",
    promise1: "No card needed",
    promise2: "Free to change or cancel",
    done: "You are booked",
    doneEyebrow: "See you soon",
    ref: "Your reference",
    doneEmail:
      "A confirmation is on its way to your inbox, with a link to change or cancel.",
    doneNote: `If anything changes, ring us on ${PHONE_DISPLAY}.`,
    seeMenu: "See the menu",
    backHome: "Back to the restaurant",
    people: (n) => (n === 1 ? "1 guest" : `${n} guests`),
    prevMonth: "Previous month",
    nextMonth: "Next month",
    closedShort: "closed",
  },
  is: {
    eyebrow: "Borðapantanir",
    title: "Bóka borð",
    lede: "Bankastræti 2, í hjarta Reykjavíkur.",
    openDaily: (h) => `Opið alla daga ${h}`,
    stepOf: (a, b) => `Skref ${a} af ${b}`,
    stepGuests: "Gestir",
    stepDay: "Dagur",
    stepTime: "Tími",
    stepDetails: "Upplýsingar",
    change: "Ýttu til að breyta",
    party: "Hvað eruð þið mörg?",
    partySub: "Við finnum borð sem passar.",
    date: "Hvaða dag?",
    dateSub: "Veldu dag til að sjá hvað er laust.",
    time: "Hvaða tími?",
    guest: "Á hvaða nafn?",
    guestSub: "Síðasta skrefið.",
    name: "Nafn",
    email: "Netfang",
    phone: "Sími",
    request: "Er eitthvað sem við ættum að vita?",
    requestHint: "Ofnæmi, barnastóll, afmæli. Hvað sem er.",
    optional: "valfrjálst",
    next: "Áfram",
    chooseTime: "Veldu tíma",
    book: "Bóka borðið",
    booking: "Bóka…",
    back: "Til baka",
    close: "Loka",
    lunch: "Hádegi",
    evening: "Kvöld",
    today: "Í dag",
    tomorrow: "Á morgun",
    noTimes: "Ekkert laust þann dag, því miður.",
    anotherDay: "Velja annan dag",
    tooLarge: (n) =>
      `Fleiri en ${n} skipuleggjum við saman, svo það er ekki hægt að bóka hér.`,
    larger: (n) => `Fleiri en ${n}?`,
    groupLink: "Sendu okkur skilaboð",
    closed: "Við erum lokuð þann dag.",
    taken: "Einhver tók borðið á meðan þú skrifaðir. Veldu annan tíma.",
    failed: `Eitthvað fór úrskeiðis. Hringdu í ${PHONE_DISPLAY}.`,
    needContact: "Netfang eða símanúmer, svo við náum í þig.",
    contactNote:
      "Netfang eða símanúmer dugar. Með netfangi færðu líka hlekk til að breyta eða afbóka.",
    hintName: "Bættu við nafni til að halda áfram",
    hintContact: "Bættu við netfangi eða síma til að halda áfram",
    promise1: "Ekkert kort nauðsynlegt",
    promise2: "Frítt að breyta eða afbóka",
    done: "Borðið er bókað",
    doneEyebrow: "Sjáumst fljótlega",
    ref: "Bókunarnúmer",
    doneEmail:
      "Staðfesting er á leiðinni í pósthólfið þitt, með hlekk til að breyta eða afbóka.",
    doneNote: `Ef eitthvað breytist, hringdu í ${PHONE_DISPLAY}.`,
    seeMenu: "Skoða matseðil",
    backHome: "Aftur á veitingastaðinn",
    people: (n) => (n === 1 ? "1 gestur" : `${n} gestir`),
    prevMonth: "Fyrri mánuður",
    nextMonth: "Næsti mánuður",
    closedShort: "lokað",
  },
};

// ── Dates, as plain YYYY-MM-DD strings so no timezone ever moves a day ───────
const pad = (n) => String(n).padStart(2, "0");
const isoOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const todayIso = () => {
  const d = new Date();
  return isoOf(d.getFullYear(), d.getMonth(), d.getDate());
};
const tomorrowIso = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return isoOf(d.getFullYear(), d.getMonth(), d.getDate());
};
const dateOf = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const minutesOf = (hhmm) =>
  Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// A step slides in from the side it was asked for, and out the other.
const slide = {
  enter: (dir) => ({ opacity: 0, x: dir * 36 }),
  center: { opacity: 1, x: 0 },
  exit: (dir) => ({ opacity: 0, x: dir * -36 }),
};

// ── Small pieces ─────────────────────────────────────────────────────────────

/** The one question on the screen. */
function Question({ title, sub }) {
  return (
    <div className="mb-7 text-center lg:mb-5">
      <h2 className="font-cormorant text-[clamp(2.1rem,8.6vw,2.8rem)] font-light italic leading-[1.08] text-[#2b1f15] lg:text-[2.35rem]">
        {title}
      </h2>
      {/* On a short screen the line under the question gives its room to the answers. */}
      {sub ? (
        <p className="mt-2.5 text-[15px] leading-relaxed text-[#2b1f15]/55 lg:mt-1.5 lg:[@media(max-height:860px)]:hidden">
          {sub}
        </p>
      ) : null}
    </div>
  );
}

/** A month at a time. Past days are not offered; whether a day has room is the time step's job. */
export function Calendar({ value, onChange, locale, labels, closed = [] }) {
  const today = todayIso();
  const selected = dateOf(value);
  const [view, setView] = useState({
    y: selected.getFullYear(),
    m: selected.getMonth(),
  });

  const now = dateOf(today);
  const atFirstMonth =
    view.y === now.getFullYear() && view.m === now.getMonth();
  // A year ahead is further than anyone plans dinner.
  const lastMonth = now.getFullYear() * 12 + now.getMonth() + 12;
  const atLastMonth = view.y * 12 + view.m >= lastMonth;

  const step = (by) =>
    setView(({ y, m }) => {
      const next = y * 12 + m + by;
      return { y: Math.floor(next / 12), m: next % 12 };
    });

  const title = capital(
    new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(
      new Date(view.y, view.m, 1),
    ),
  );
  const weekdays = useMemo(
    () =>
      // 1 January 2024 was a Monday.
      Array.from({ length: 7 }, (_, i) =>
        new Intl.DateTimeFormat(locale, { weekday: "short" })
          .format(new Date(2024, 0, 1 + i))
          .replace(".", "")
          .slice(0, 3),
      ),
    [locale],
  );

  const offset = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [
    ...Array(offset).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];

  const arrow =
    "flex h-11 w-11 items-center justify-center rounded-full border border-[#2b1f15]/12 text-[#2b1f15]/70 lg:h-9 lg:w-9 " +
    "transition-colors hover:border-[#2b1f15]/30 hover:text-[#2b1f15] disabled:cursor-default disabled:opacity-25 disabled:hover:border-[#2b1f15]/12";

  return (
    <div className="rounded-[24px] border border-[#2b1f15]/10 bg-white/60 p-4">
      <div className="mb-3 flex items-center justify-between lg:mb-2">
        <button
          type="button"
          onClick={() => step(-1)}
          disabled={atFirstMonth}
          aria-label={labels.prev}
          className={arrow}
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <div
          className="font-cormorant text-[1.4rem] text-[#2b1f15]"
          aria-live="polite"
        >
          {title}
        </div>
        <button
          type="button"
          onClick={() => step(1)}
          disabled={atLastMonth}
          aria-label={labels.next}
          className={arrow}
        >
          <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center">
        {weekdays.map((w) => (
          <div
            key={w}
            className="pb-2 text-[10px] font-medium uppercase tracking-[0.16em] text-[#2b1f15]/40"
          >
            {w}
          </div>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <div key={`gap-${i}`} />;
          const iso = isoOf(view.y, view.m, d);
          const shut = closed.includes(iso);
          const past = iso < today;
          const isSelected = iso === value && !shut;
          const isToday = iso === today;
          return (
            <div key={iso} className="flex justify-center py-0.5">
              <button
                type="button"
                disabled={past || shut}
                onClick={() => onChange(iso)}
                aria-pressed={isSelected}
                aria-label={`${new Intl.DateTimeFormat(locale, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                }).format(
                  new Date(view.y, view.m, d),
                )}${shut ? `, ${labels.closed}` : ""}`}
                className={`relative flex h-11 w-11 items-center justify-center rounded-full text-[16px] tabular-nums transition-colors duration-150 lg:h-9 lg:w-9 lg:text-[15px] ${
                  isSelected
                    ? "bg-[#2b1f15] font-medium text-[#f9f4ec] shadow-[0_6px_16px_-6px_rgba(43,31,21,0.6)]"
                    : shut
                      ? // Closed: still readable, struck through, so it is clear why it cannot be picked.
                        "cursor-default text-[#2b1f15]/30 line-through decoration-[#ff914d]/70"
                      : past
                        ? "cursor-default text-[#2b1f15]/20"
                        : "text-[#2b1f15] hover:bg-[#ff914d]/15 active:bg-[#ff914d]/25"
                }`}
              >
                {d}
                {isToday && !isSelected ? (
                  <span
                    className="absolute bottom-1.5 h-1 w-1 rounded-full bg-[#ff914d] lg:bottom-1"
                    aria-hidden
                  />
                ) : null}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SlotGroup({ label, slots, time, onPick }) {
  if (slots.length === 0) return null;
  return (
    <div>
      <div className="mb-3 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-[#2b1f15]/45">
        {label}
      </div>
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        {slots.map((s) => {
          const on = time === s.time;
          return (
            <button
              key={s.time}
              type="button"
              onClick={() => onPick(s.time)}
              aria-pressed={on}
              className={`h-[52px] rounded-full text-[17px] ${pillClass(on)}`}
            >
              {s.time}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Notice({ children }) {
  return (
    <div className="rounded-[24px] border border-[#2b1f15]/10 bg-white/60 px-6 py-6 text-center text-[15px] leading-relaxed text-[#2b1f15]/75">
      {children}
    </div>
  );
}

function SummaryRows({ party, date, time }) {
  const rows = [
    { icon: Users, text: party },
    { icon: CalendarDays, text: date },
    { icon: Clock, text: time },
  ];
  return (
    <ul className="space-y-4">
      {rows.map(({ icon: Icon, text }, i) => (
        <li key={i} className="flex items-center gap-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#ff914d]">
            <Icon className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <span className="text-[17px] tabular-nums text-[#f0ebe3]">
            {text}
          </span>
        </li>
      ))}
    </ul>
  );
}

const inkLink =
  "text-[#2b1f15] underline decoration-[#ff914d] decoration-1 underline-offset-4";

export default function BookTableForm({ language = "en" }) {
  const t = COPY[language] ?? COPY.en;
  const locale = language === "is" ? "is-IS" : "en-GB";
  const pathname = usePathname();

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);

  const [date, setDate] = useState(todayIso());
  const [party, setParty] = useState(2);
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState([]);
  const [state, setState] = useState("loading"); // idle | loading | tooLarge | closed
  const [limit, setLimit] = useState(12);
  const [closedDates, setClosedDates] = useState([]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [request, setRequest] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);
  const [groupOpen, setGroupOpen] = useState(false);
  const closeGroup = useCallback(() => setGroupOpen(false), []);

  const go = useCallback(
    (to) => {
      setDir(to > step ? 1 : -1);
      setStep(to);
    },
    [step],
  );

  // Each new question starts at its top.
  const scroller = useRef(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [step, done]);

  // Below desktop the journey is the whole screen, so the page behind must not scroll under it.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const before = document.body.style.overflow;
    const apply = () => {
      document.body.style.overflow = mq.matches ? "hidden" : before;
    };
    apply();
    mq.addEventListener("change", apply);
    return () => {
      mq.removeEventListener("change", apply);
      document.body.style.overflow = before;
    };
  }, []);

  const load = useCallback(async () => {
    setState("loading");
    setTime("");
    try {
      const res = await fetch(
        `/api/restaurant/availability?date=${date}&party=${party}`,
      );
      const data = await res.json();
      if (data.onlinePartyLimit) setLimit(data.onlinePartyLimit);
      if (Array.isArray(data.closedDates)) setClosedDates(data.closedDates);
      if (data.tooLarge) {
        setState("tooLarge");
        setSlots([]);
        return;
      }
      if (data.closed) {
        setState("closed");
        setSlots([]);
        return;
      }
      setSlots((data.slots ?? []).filter((s) => s.free));
      setState("idle");
    } catch {
      setSlots([]);
      setState("idle");
    }
  }, [date, party]);

  useEffect(() => {
    load();
  }, [load]);

  const nameOk = name.trim().length >= 2;
  const contactOk = Boolean(email.trim() || phone.trim());
  const ready = Boolean(time) && nameOk && contactOk;

  const submit = async (e) => {
    e.preventDefault();
    // Enter in a field on an earlier screen means "carry on", not "book".
    if (step < 3) return;
    setError("");
    if (!ready) return setError(!nameOk ? t.hintName : t.needContact);
    setSending(true);
    try {
      const res = await fetch("/api/restaurant/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          time,
          party,
          name,
          email,
          phone,
          request,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "taken") {
          // Their time is gone: back to the times, which are read afresh.
          setError(t.taken);
          go(2);
          load();
        } else if (data.error === "tooLarge") {
          setError(t.tooLarge(data.onlinePartyLimit));
        } else {
          setError(t.failed);
        }
        return;
      }
      setDir(1);
      setDone({ ...data, emailed: Boolean(email), name: name.trim(), email: email.trim(), request: request.trim() });
    } catch {
      setError(t.failed);
    } finally {
      setSending(false);
    }
  };

  // Tapping an answer is the answer: a beat to see it land, then the next question.
  const advance = (to) => window.setTimeout(() => go(to), 170);
  const pickParty = (n) => {
    setParty(n);
    advance(1);
  };
  const pickDate = (iso) => {
    setDate(iso);
    advance(2);
  };
  const pickTime = (value) => {
    setError("");
    setTime(value);
    advance(3);
  };

  const fmt = (iso, opts) =>
    capital(new Intl.DateTimeFormat(locale, opts).format(dateOf(iso)));
  const longDate = (iso) =>
    fmt(iso, { weekday: "long", day: "numeric", month: "long" });
  const shortDate = (iso) =>
    iso === todayIso()
      ? t.today
      : iso === tomorrowIso()
        ? t.tomorrow
        : fmt(iso, { weekday: "short", day: "numeric", month: "short" });

  const lunch = slots.filter((s) => minutesOf(s.time) < EVENING_FROM);
  const evening = slots.filter((s) => minutesOf(s.time) >= EVENING_FROM);
  const hint =
    step === 3 && !ready ? (!nameOk ? t.hintName : t.hintContact) : "";
  const homeHref = localizeHref(pathname, "/restaurant");

  // Booked: the confirmation has the whole screen to itself, not the panel.
  if (done) {
    return (
      <Confirmation
        booking={done}
        language={language}
        longDate={longDate}
        people={t.people}
        menuHref={localizeHref(pathname, "/restaurant/menu")}
        homeHref={homeHref}
      />
    );
  }

  const round =
    "flex h-10 w-10 items-center justify-center rounded-full border border-[#2b1f15]/12 bg-white/70 text-[#2b1f15]/75 " +
    "transition-colors hover:border-[#2b1f15]/30 hover:text-[#2b1f15]";

  return (
    <div
      data-navbar-theme="light"
      className="relative bg-[#f9f4ec] text-[#2b1f15] lg:overflow-x-clip"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 hidden h-[460px] w-[90vw] max-w-[760px] -translate-x-1/2 rounded-full bg-[#ff914d]/[0.09] blur-[120px] lg:block"
      />

      {/* Placement. Below desktop width (phones, tablets, a narrowed window)
          the journey covers the whole screen, navbar and logo included, so
          nothing of the site can sit on it. From `lg` it is a panel on the
          right, below the navbar's 76px bar, and the title column on the left
          starts below the round logo, which hangs to about 164px. */}
      <div className="relative mx-auto min-h-[100dvh] w-full max-w-6xl lg:flex lg:items-center lg:justify-between lg:gap-16 lg:px-8 lg:pb-10 lg:pt-[6.5rem]">
        {/* Wide screens: the title and where to find us, beside the panel. */}
        <motion.header
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="hidden min-w-0 flex-1 lg:block lg:self-start lg:pt-[5.75rem]"
        >
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase tracking-[0.35em] text-[#ff914d]">
              {t.eyebrow}
            </span>
            <div className="h-px w-12 bg-gradient-to-r from-[#ff914d]/50 to-transparent" />
          </div>
          <h1
            className="mt-5 font-cormorant font-light italic leading-[1.02] text-[#2b1f15]"
            style={{ fontSize: "clamp(3.25rem, 5.4vw, 5rem)" }}
          >
            {t.title}
          </h1>
          <p className="mt-5 max-w-sm text-base leading-relaxed text-[#2b1f15]/65">
            {t.lede}
          </p>
          <ul className="mt-9 space-y-3.5 text-[15px] text-[#2b1f15]/70">
            <li className="flex items-center gap-3">
              <MapPin
                className="h-4 w-4 shrink-0 text-[#ff914d]"
                strokeWidth={1.75}
              />
              Bankastræti 2, 101 Reykjavík
            </li>
            <li className="flex items-center gap-3">
              <Clock
                className="h-4 w-4 shrink-0 text-[#ff914d]"
                strokeWidth={1.75}
              />
              {t.openDaily(hoursRange())}
            </li>
            <li className="flex items-center gap-3">
              <Phone
                className="h-4 w-4 shrink-0 text-[#ff914d]"
                strokeWidth={1.75}
              />
              <a href={PHONE_HREF} className="hover:text-[#2b1f15]">
                {PHONE_DISPLAY}
              </a>
            </li>
          </ul>
        </motion.header>

        {/* ── The journey ───────────────────────────────────────────────────
            Phone: fixed over everything, navbar included (which is z-210).
            Wider: a panel in the page. */}
        <motion.form
          onSubmit={submit}
          noValidate
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="fixed inset-0 z-[250] flex flex-col overflow-hidden bg-[#f9f4ec] lg:relative lg:inset-auto lg:z-auto lg:min-h-[540px] lg:h-[min(820px,calc(100dvh-9rem))] lg:w-full lg:max-w-[560px] lg:shrink-0 lg:rounded-[32px] lg:border lg:border-[#2b1f15]/10 lg:bg-[#fbf7f0] lg:shadow-[0_40px_100px_-50px_rgba(43,31,21,0.4)]"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -top-40 left-1/2 h-72 w-[130%] -translate-x-1/2 rounded-full bg-[#ff914d]/[0.11] blur-[90px]"
          />

          {/* Back, where you are, and the way out. */}
          <div className="relative mx-auto w-full max-w-[520px] lg:max-w-none flex shrink-0 items-center justify-between px-4 pb-3 pt-[max(0.875rem,env(safe-area-inset-top))] lg:px-6 lg:pt-5">
            {step > 0 && !done ? (
              <button
                type="button"
                onClick={() => go(step - 1)}
                aria-label={t.back}
                className={round}
              >
                <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
            ) : (
              <span className="h-10 w-10" aria-hidden />
            )}
            {/* Below `lg` there is no title beside the panel, so the panel carries it. */}
            <h1 className="text-[11px] font-medium uppercase tracking-[0.34em] text-[#ff914d] lg:hidden">
              {t.title}
            </h1>
            <span className="hidden text-[11px] uppercase tracking-[0.28em] text-[#2b1f15]/45 lg:block">
              {done ? t.doneEyebrow : t.stepOf(step + 1, STEPS)}
            </span>
            <Link
              href={homeHref}
              aria-label={t.close}
              className={`${round} lg:hidden`}
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </Link>
            <span className="hidden h-10 w-10 lg:block" aria-hidden />
          </div>

          {/* Four lines, one to a step, and under each its answer. An answered
              step shows what was chosen and goes back to it when tapped; the
              step being asked is named in orange; the ones to come, faintly. */}
          <ol
            className="relative mx-auto grid w-full max-w-[520px] shrink-0 grid-cols-4 gap-1.5 px-5 pb-1 lg:max-w-none lg:px-10"
            aria-label={t.stepOf(done ? STEPS : step + 1, STEPS)}
          >
            {[
              {
                label: t.stepGuests,
                value: t.people(party),
                full: t.people(party),
              },
              {
                label: t.stepDay,
                value: shortDate(date),
                full: longDate(date),
              },
              { label: t.stepTime, value: time, full: time },
              { label: t.stepDetails, value: "", full: "" },
            ].map((s, i) => {
              const answered = (done || i < step) && s.value;
              const current = !done && i === step;
              const reached = done || i <= step;
              return (
                <li key={i} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => go(i)}
                    disabled={!answered || Boolean(done)}
                    aria-current={current ? "step" : undefined}
                    aria-label={
                      answered ? `${s.label}: ${s.full}. ${t.change}` : s.label
                    }
                    className="group block w-full pt-1 text-center disabled:cursor-default"
                  >
                    {/* The line: done steps solid, the one being asked glows. */}
                    <span className="relative block h-[3px] rounded-full bg-[#2b1f15]/10">
                      <motion.span
                        className={`absolute inset-y-0 left-0 block rounded-full ${
                          current
                            ? "bg-gradient-to-r from-[#ff914d] to-[#ffb06a] shadow-[0_0_10px_rgba(255,145,77,0.55)]"
                            : "bg-[#ff914d]"
                        }`}
                        initial={false}
                        animate={{ width: reached ? "100%" : "0%" }}
                        transition={{ duration: 0.5, ease: EASE }}
                      />
                    </span>
                    <span className="relative mt-2.5 block h-5">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={
                            answered
                              ? `v-${s.value}`
                              : current
                                ? "now"
                                : "later"
                          }
                          initial={{ opacity: 0, y: 5, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -5, scale: 0.96 }}
                          transition={{ duration: 0.28, ease: EASE }}
                          className="absolute inset-0 flex items-center justify-center gap-1.5"
                        >
                          {answered ? (
                            // What they chose: plain and a little heavier, so it
                            // reads at a glance on a small screen.
                            <span className="truncate text-[13px] font-medium leading-none tabular-nums text-[#2b1f15] decoration-[#ff914d] underline-offset-4 group-hover:underline">
                              {s.value}
                            </span>
                          ) : current ? (
                            <>
                              <span
                                className="relative flex h-1.5 w-1.5 shrink-0"
                                aria-hidden
                              >
                                <span className="absolute inset-0 animate-ping rounded-full bg-[#ff914d]/60 [animation-duration:1.8s]" />
                                <span className="relative h-1.5 w-1.5 rounded-full bg-[#ff914d]" />
                              </span>
                              <span className="truncate text-[10px] font-semibold uppercase leading-none tracking-[0.18em] text-[#ff914d]">
                                {s.label}
                              </span>
                            </>
                          ) : (
                            <span className="truncate text-[10px] uppercase leading-none tracking-[0.18em] text-[#2b1f15]/30">
                              {s.label}
                            </span>
                          )}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* ── The question ──────────────────────────────────────────────── */}
          <div
            ref={scroller}
            className="relative flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-6 pb-8 pt-5 lg:px-10 lg:pb-5 lg:pt-3"
          >
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div
                key={done ? "done" : step}
                custom={dir}
                variants={slide}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.32, ease: EASE }}
                className="mx-auto w-full max-w-[520px] lg:max-w-none"
              >
                {done ? (
                  <div className="pt-2 text-center">
                    <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-full bg-[#ff914d] text-[#1a1410] shadow-[0_14px_34px_-12px_rgba(255,145,77,0.8)]">
                      <Check className="h-7 w-7" strokeWidth={2.25} />
                    </div>
                    <Question title={t.done} />
                    <div className="relative overflow-hidden rounded-[28px] bg-[#1e1610] px-7 py-7 text-left text-[#f0ebe3] shadow-[0_30px_80px_-30px_rgba(26,18,8,0.6)]">
                      <div
                        aria-hidden
                        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#ff914d]/[0.14] blur-[80px]"
                      />
                      <div className="relative">
                        <div className="text-[11px] uppercase tracking-[0.3em] text-[#ff914d]">
                          {t.ref}
                        </div>
                        <div className="mt-2 font-mono text-[2rem] font-medium tracking-[0.08em] text-[#f0ebe3]">
                          {done.reference}
                        </div>
                        <div className="my-6 h-px bg-white/10" />
                        <SummaryRows
                          party={t.people(done.party)}
                          date={longDate(done.date)}
                          time={done.time}
                        />
                      </div>
                    </div>
                    <p className="mx-auto mt-7 max-w-sm text-[15px] leading-relaxed text-[#2b1f15]/70">
                      {done.emailed ? `${t.doneEmail} ` : ""}
                      {t.doneNote}
                    </p>
                  </div>
                ) : step === 0 ? (
                  <div>
                    <Question title={t.party} sub={t.partySub} />
                    <div className="mx-auto grid max-w-[340px] grid-cols-4 gap-3 lg:max-w-[300px]">
                      {Array.from({ length: limit }, (_, i) => i + 1).map(
                        (n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => pickParty(n)}
                            aria-pressed={party === n}
                            aria-label={t.people(n)}
                            className={`aspect-square w-full rounded-full text-[21px] ${pillClass(party === n)}`}
                          >
                            {n}
                          </button>
                        ),
                      )}
                    </div>
                    <p className="mt-8 text-center text-[15px] text-[#2b1f15]/55 lg:mt-6">
                      {t.larger(limit)}{" "}
                      <button
                        type="button"
                        onClick={() => setGroupOpen(true)}
                        className={inkLink}
                      >
                        {t.groupLink}
                      </button>
                    </p>
                  </div>
                ) : step === 1 ? (
                  <div>
                    <Question title={t.date} sub={t.dateSub} />
                    {/* Shortcuts. On a short laptop screen the calendar needs the room more. */}
                    <div className="mb-4 flex justify-center gap-2.5 lg:mb-3 lg:[@media(max-height:800px)]:hidden">
                      {[
                        { iso: todayIso(), label: t.today },
                        { iso: tomorrowIso(), label: t.tomorrow },
                      ]
                        .filter((q) => !closedDates.includes(q.iso))
                        .map((q) => (
                          <button
                            key={q.iso}
                            type="button"
                            onClick={() => pickDate(q.iso)}
                            aria-pressed={date === q.iso}
                            className={`h-11 rounded-full px-6 text-[15px] lg:h-10 ${pillClass(date === q.iso)}`}
                          >
                            {q.label}
                          </button>
                        ))}
                    </div>
                    <Calendar
                      value={date}
                      onChange={pickDate}
                      locale={locale}
                      labels={{
                        prev: t.prevMonth,
                        next: t.nextMonth,
                        closed: t.closedShort,
                      }}
                      closed={closedDates}
                    />
                  </div>
                ) : step === 2 ? (
                  <div aria-live="polite">
                    <Question
                      title={t.time}
                      sub={`${longDate(date)} · ${t.people(party)}`}
                    />
                    {error ? (
                      <p
                        role="alert"
                        className="mb-5 rounded-2xl border border-[#c2410c]/25 bg-[#ff914d]/10 px-4 py-3 text-center text-sm leading-relaxed text-[#8a3a12]"
                      >
                        {error}
                      </p>
                    ) : null}
                    {state === "loading" ? (
                      <div
                        className="grid grid-cols-3 gap-2.5 sm:grid-cols-4"
                        aria-hidden
                      >
                        {Array.from({ length: 12 }, (_, i) => (
                          <div
                            key={i}
                            className="h-[52px] animate-pulse rounded-full bg-[#2b1f15]/[0.06]"
                          />
                        ))}
                      </div>
                    ) : state === "tooLarge" ? (
                      <Notice>
                        {t.tooLarge(limit)}
                        <div className="mt-3">
                          <button
                            type="button"
                            onClick={() => setGroupOpen(true)}
                            className={inkLink}
                          >
                            {t.groupLink}
                          </button>
                        </div>
                      </Notice>
                    ) : state === "closed" || slots.length === 0 ? (
                      <Notice>
                        {state === "closed" ? t.closed : t.noTimes}
                        <div className="mt-3">
                          <button
                            type="button"
                            onClick={() => go(1)}
                            className={inkLink}
                          >
                            {t.anotherDay}
                          </button>
                        </div>
                      </Notice>
                    ) : (
                      <div className="space-y-7">
                        <SlotGroup
                          label={t.lunch}
                          slots={lunch}
                          time={time}
                          onPick={pickTime}
                        />
                        <SlotGroup
                          label={t.evening}
                          slots={evening}
                          time={time}
                          onPick={pickTime}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <Question title={t.guest} sub={t.guestSub} />
                    <div className="space-y-5">
                      <Field label={t.name}>
                        <input
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          autoComplete="name"
                          enterKeyHint="next"
                          className={fieldClass}
                        />
                      </Field>
                      <div className="grid gap-5 sm:grid-cols-2">
                        <Field label={t.email}>
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            inputMode="email"
                            enterKeyHint="next"
                            className={fieldClass}
                          />
                        </Field>
                        <Field label={t.phone}>
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            autoComplete="tel"
                            inputMode="tel"
                            enterKeyHint="next"
                            className={fieldClass}
                          />
                        </Field>
                      </div>
                      <p className="text-sm leading-relaxed text-[#2b1f15]/50">
                        {t.contactNote}
                      </p>
                      <Field label={t.request} hint={t.optional}>
                        <textarea
                          value={request}
                          onChange={(e) => setRequest(e.target.value)}
                          placeholder={t.requestHint}
                          rows={3}
                          className={`${fieldBase} min-h-[104px] resize-none py-3.5 leading-relaxed`}
                        />
                      </Field>
                      <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 pt-1 text-[13px] text-[#2b1f15]/60">
                        {[t.promise1, t.promise2].map((line) => (
                          <li key={line} className="flex items-center gap-2">
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-[#ff914d]"
                              strokeWidth={2.25}
                            />
                            {line}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* ── The one button, at the thumb ──────────────────────────────── */}
          <div className="relative shrink-0 border-t border-[#2b1f15]/[0.07] bg-[#f9f4ec]/90 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 backdrop-blur lg:bg-transparent lg:px-10 lg:pb-6 lg:pt-4">
            <div className="mx-auto w-full max-w-[520px] lg:max-w-none">
              {done ? (
                <div className="space-y-3 text-center">
                  <Link
                    href={localizeHref(pathname, "/restaurant/menu")}
                    className="flex h-14 w-full items-center justify-center rounded-full bg-[#2b1f15] text-[16px] font-medium text-[#f9f4ec] transition-transform duration-200 active:scale-[0.99]"
                  >
                    {t.seeMenu}
                  </Link>
                  <Link
                    href={homeHref}
                    className="inline-block py-1 text-[15px] text-[#2b1f15]/65 hover:text-[#2b1f15]"
                  >
                    {t.backHome}
                  </Link>
                </div>
              ) : step < 3 ? (
                <button
                  type="button"
                  onClick={() => go(step + 1)}
                  disabled={step === 2 && !time}
                  className="flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-[#2b1f15] text-[16px] font-medium text-[#f9f4ec] transition-all duration-200 active:scale-[0.99] disabled:bg-[#2b1f15]/[0.08] disabled:text-[#2b1f15]/40"
                >
                  {step === 2 && !time ? t.chooseTime : t.next}
                  {step === 2 && !time ? null : (
                    <ArrowRight
                      className="h-[18px] w-[18px]"
                      strokeWidth={1.75}
                    />
                  )}
                </button>
              ) : (
                <>
                  {error ? (
                    <p
                      role="alert"
                      className="mb-3 rounded-2xl border border-[#c2410c]/25 bg-[#ff914d]/10 px-4 py-3 text-center text-sm leading-relaxed text-[#8a3a12]"
                    >
                      {error}
                    </p>
                  ) : null}
                  <button
                    type="submit"
                    disabled={!ready || sending}
                    className="h-14 w-full rounded-full bg-[#ff914d] text-[16px] font-semibold tracking-wide text-[#1a1410] shadow-[0_14px_30px_-14px_rgba(255,145,77,0.9)] transition-all duration-200 hover:brightness-105 active:scale-[0.99] disabled:bg-[#2b1f15]/[0.08] disabled:text-[#2b1f15]/40 disabled:shadow-none"
                  >
                    {sending ? t.booking : t.book}
                  </button>
                  {hint ? (
                    <p
                      className="mt-2.5 text-center text-xs text-[#2b1f15]/50"
                      aria-live="polite"
                    >
                      {hint}
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </motion.form>
      </div>

      <GroupEnquirySheet
        open={groupOpen}
        onClose={closeGroup}
        language={language}
        limit={limit}
        date={date}
        today={todayIso()}
        prefill={{ name, email, phone }}
      />
    </div>
  );
}
