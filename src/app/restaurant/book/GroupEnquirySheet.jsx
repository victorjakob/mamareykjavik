"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Minus, Plus, X } from "lucide-react";
import { Eyebrow, Field, fieldBase, fieldClass, pillClass } from "./ui";

/**
 * A party too large to book online writes to the restaurant instead.
 *
 * A sheet over the booking page rather than a page of its own: the guest got
 * here by trying to book, and what they already chose (the day, their name)
 * comes with them. It rises from the bottom on a phone and sits in the middle
 * on anything wider.
 *
 * Nothing is booked by this. It sends one email to the restaurant, and
 * somebody there writes back.
 */

const EASE = [0.22, 1, 0.36, 1];

const COPY = {
  en: {
    eyebrow: "Larger groups",
    title: "A table for a crowd",
    lede: (n) => `More than ${n} of you we plan together. Tell us what you have in mind and we will write back.`,
    party: "How many of you?",
    date: "Which day?",
    when: "Time of day",
    lunch: "Lunch",
    evening: "Evening",
    flexible: "Flexible",
    name: "Name",
    email: "Email",
    phone: "Phone",
    message: "Tell us about it",
    messageHint: "The occasion, allergies, one long table. Anything that helps us plan.",
    optional: "optional",
    send: "Send the message",
    sending: "Sending…",
    needName: "Your name, so we know who is writing.",
    needContact: "An email or a phone number, so we can answer.",
    failed: "That did not send. Please try again in a moment.",
    doneTitle: "Message sent",
    done: "Thank you. Nothing is booked yet: we will read this and write back to you.",
    close: "Close",
    fewer: "One fewer",
    more: "One more",
  },
  is: {
    eyebrow: "Stærri hópar",
    title: "Borð fyrir hópinn",
    lede: (n) => `Fleiri en ${n} skipuleggjum við saman. Segðu okkur hvað þú hefur í huga og við svörum þér.`,
    party: "Hvað eruð þið mörg?",
    date: "Hvaða dag?",
    when: "Tími dags",
    lunch: "Hádegi",
    evening: "Kvöld",
    flexible: "Sveigjanlegt",
    name: "Nafn",
    email: "Netfang",
    phone: "Sími",
    message: "Segðu okkur frá",
    messageHint: "Tilefnið, ofnæmi, eitt langborð. Allt sem hjálpar okkur að skipuleggja.",
    optional: "valfrjálst",
    send: "Senda skilaboðin",
    sending: "Sendi…",
    needName: "Nafnið þitt, svo við vitum hver skrifar.",
    needContact: "Netfang eða símanúmer, svo við getum svarað.",
    failed: "Þetta sendist ekki. Reyndu aftur eftir augnablik.",
    doneTitle: "Skilaboðin eru send",
    done: "Takk fyrir. Ekkert er bókað enn: við lesum þetta og svörum þér.",
    close: "Loka",
    fewer: "Einum færri",
    more: "Einum fleiri",
  },
};

export default function GroupEnquirySheet({ open, onClose, language = "en", limit = 12, date, today, prefill = {} }) {
  const t = COPY[language] ?? COPY.en;
  const smallest = limit + 1;

  const [party, setParty] = useState(smallest);
  const [day, setDay] = useState(date ?? "");
  const [when, setWhen] = useState("evening");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // a trap for bots; people never see it
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const firstField = useRef(null);

  // Each time it opens, it starts from what the guest has already told the page.
  useEffect(() => {
    if (!open) return;
    setParty((p) => Math.max(p, smallest));
    setDay(date ?? "");
    setName((v) => v || prefill.name || "");
    setEmail((v) => v || prefill.email || "");
    setPhone((v) => v || prefill.phone || "");
    setError("");
    setSent(false);
    // Only on opening: what they type afterwards is theirs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // The page behind stays still, and Escape closes.
  useEffect(() => {
    if (!open) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) return setError(t.needName);
    if (!email.trim() && !phone.trim()) return setError(t.needContact);
    setSending(true);
    try {
      const res = await fetch("/api/restaurant/group-enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, party, date: day, when, message, language, website }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || data?.ok !== true) return setError(t.failed);
      setSent(true);
    } catch {
      setError(t.failed);
    } finally {
      setSending(false);
    }
  };

  if (typeof document === "undefined") return null;

  const stepper =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#2b1f15]/12 bg-white/60 text-[#2b1f15] " +
    "transition-colors hover:border-[#ff914d] hover:bg-[#ff914d]/10 disabled:opacity-30 disabled:hover:border-[#2b1f15]/12 disabled:hover:bg-white/60";

  return createPortal(
    <AnimatePresence>
      {open ? (
        // Above the navbar (z-210) and the chat launcher (z-9999): while this
        // is open it is the only thing to do.
        <div className="fixed inset-0 z-[10000] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#1a1208]/60 backdrop-blur-[3px]"
            aria-hidden
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="group-enquiry-title"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.4, ease: EASE }}
            // With a mouse, start typing at once. On a phone that would throw the
            // keyboard over the form before the guest has read it.
            onAnimationComplete={() => {
              if (window.matchMedia("(pointer: fine)").matches) firstField.current?.focus({ preventScroll: true });
            }}
            className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-[#f9f4ec] text-[#2b1f15] shadow-[0_-20px_80px_-20px_rgba(26,18,8,0.5)] sm:max-h-[88dvh] sm:max-w-[560px] sm:rounded-[28px]"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[80%] -translate-x-1/2 rounded-full bg-[#ff914d]/[0.12] blur-[90px]"
            />
            {/* The grip a bottom sheet has on a phone. */}
            <div aria-hidden className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-[#2b1f15]/15 sm:hidden" />
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#2b1f15]/12 bg-white/70 text-[#2b1f15]/70 transition-colors hover:border-[#2b1f15]/30 hover:text-[#2b1f15]"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <div
              className="relative overflow-y-auto overscroll-contain px-5 pt-7 sm:px-9 sm:pt-10"
              style={{ paddingBottom: "max(1.75rem, env(safe-area-inset-bottom))" }}
            >
              {sent ? (
                <div className="py-10 text-center sm:py-14">
                  <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-full bg-[#ff914d] text-[#1a1410] shadow-[0_14px_34px_-12px_rgba(255,145,77,0.8)]">
                    <Check className="h-7 w-7" strokeWidth={2.25} />
                  </div>
                  <h2
                    id="group-enquiry-title"
                    className="font-cormorant text-[2.3rem] font-light italic leading-tight text-[#2b1f15]"
                  >
                    {t.doneTitle}
                  </h2>
                  <p className="mx-auto mt-4 max-w-sm text-[15px] leading-relaxed text-[#2b1f15]/70">{t.done}</p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-8 inline-flex h-12 items-center justify-center rounded-full bg-[#2b1f15] px-9 text-sm font-semibold tracking-wide text-[#f9f4ec] transition-transform duration-200 hover:scale-[1.02]"
                  >
                    {t.close}
                  </button>
                </div>
              ) : (
                <form onSubmit={submit} noValidate>
                  <div className="text-center">
                    <Eyebrow>{t.eyebrow}</Eyebrow>
                    <h2
                      id="group-enquiry-title"
                      className="mt-4 font-cormorant text-[2.2rem] font-light italic leading-[1.05] text-[#2b1f15] sm:text-[2.6rem]"
                    >
                      {t.title}
                    </h2>
                    <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-[#2b1f15]/65">
                      {t.lede(limit)}
                    </p>
                  </div>

                  <div className="mt-8 space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label={t.party}>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setParty((p) => Math.max(smallest, p - 1))}
                            disabled={party <= smallest}
                            aria-label={t.fewer}
                            className={stepper}
                          >
                            <Minus className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={smallest}
                            max={500}
                            value={party}
                            onChange={(e) => setParty(Math.max(0, Math.min(500, Math.round(Number(e.target.value) || 0))))}
                            onBlur={() => setParty((p) => Math.max(smallest, p))}
                            className={`${fieldClass} min-w-0 flex-1 text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                          />
                          <button
                            type="button"
                            onClick={() => setParty((p) => Math.min(500, Math.max(smallest, p) + 1))}
                            aria-label={t.more}
                            className={stepper}
                          >
                            <Plus className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </Field>
                      <Field label={t.date} hint={t.optional}>
                        <input
                          type="date"
                          value={day}
                          min={today}
                          onChange={(e) => setDay(e.target.value)}
                          className={`${fieldClass} appearance-none`}
                        />
                      </Field>
                    </div>

                    <div>
                      <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#2b1f15]/60">
                        {t.when}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {["lunch", "evening", "flexible"].map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setWhen(k)}
                            aria-pressed={when === k}
                            className={`h-11 rounded-full text-[15px] ${pillClass(when === k)}`}
                          >
                            {t[k]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <Field label={t.name}>
                      <input
                        ref={firstField}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        className={fieldClass}
                      />
                    </Field>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label={t.email}>
                        <input
                          type="email"
                          inputMode="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          autoComplete="email"
                          className={fieldClass}
                        />
                      </Field>
                      <Field label={t.phone}>
                        <input
                          type="tel"
                          inputMode="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          autoComplete="tel"
                          className={fieldClass}
                        />
                      </Field>
                    </div>
                    <Field label={t.message} hint={t.optional}>
                      <textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={t.messageHint}
                        rows={4}
                        className={`${fieldBase} min-h-[120px] resize-none py-3.5 leading-relaxed`}
                      />
                    </Field>

                    {/* Not for people. Off-screen rather than display:none, which some bots skip. */}
                    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                      <label>
                        Website
                        <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                      </label>
                    </div>
                  </div>

                  {error ? (
                    <p
                      role="alert"
                      className="mt-5 rounded-2xl border border-[#c2410c]/25 bg-[#ff914d]/10 px-4 py-3 text-sm leading-relaxed text-[#8a3a12]"
                    >
                      {error}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    disabled={sending}
                    className="mt-6 h-[54px] w-full rounded-full bg-[#ff914d] text-[15px] font-semibold tracking-wide text-[#1a1410] transition-all duration-200 hover:brightness-105 enabled:hover:scale-[1.01] disabled:opacity-60"
                  >
                    {sending ? t.sending : t.send}
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
