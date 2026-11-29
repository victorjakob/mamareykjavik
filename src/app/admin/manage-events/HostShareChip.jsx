"use client";
// Admin-only chip on each event card: how much of the ticket money goes back
// to the host. Empty = the default (70%); 0% = Mama's own event. The finance
// chat in Mama Manager uses it to report what Mama actually keeps.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Percent } from "lucide-react";
import { apiFetch } from "@/lib/api/client";

const PRESETS = [0, 50, 60, 70, 80, 100];

export default function HostShareChip({ event, defaultPct, onSaved }) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const ref = useRef(null); // the chip
  const pop = useRef(null); // the popover, rendered in a portal (the card clips its contents)
  const [pos, setPos] = useState(null);

  const own = event.host_share_pct == null ? null : Number(event.host_share_pct);
  const shown = own ?? defaultPct;

  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const place = () => {
      const r = ref.current.getBoundingClientRect();
      const width = 240;
      const height = pop.current?.offsetHeight || 180;
      // Below the chip, or above it when the screen ends first (phones).
      const below = r.bottom + 6;
      const top = below + height > window.innerHeight - 8 && r.top - height - 6 > 8 ? r.top - height - 6 : below;
      setPos({ top, left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)) });
    };
    place();
    const again = requestAnimationFrame(place); // once more with the popover's real height
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(again);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (ref.current?.contains(e.target) || pop.current?.contains(e.target)) return;
      setOpen(false);
    };
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const save = async (value) => {
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch("/api/admin/event-host-share", {
        method: "PUT",
        body: { event_id: event.id, host_share_pct: value },
      });
      onSaved?.(event.id, res.host_share_pct);
      setOpen(false);
      setCustom("");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const label = shown == null ? "Host share" : own === 0 ? "Our event · 0%" : `Host ${shown}%${own == null ? " · default" : ""}`;

  return (
    <span ref={ref} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition-opacity hover:opacity-80"
        style={{ background: "#f5f3ff", color: "#5b21b6", border: "1px solid #ddd6fe" }}
        title="Share of ticket money (after the online fee) paid to the host"
        aria-expanded={open}
      >
        {saving ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <Percent className="w-2.5 h-2.5" />}
        {label}
      </button>

      {open && pos && createPortal(
        <div
          ref={pop}
          role="dialog"
          aria-label="Host share"
          className="fixed z-50 w-60 rounded-xl p-3 text-[12px]"
          style={{ top: pos.top, left: pos.left, background: "#fff", border: "1px solid #e8ddd3", boxShadow: "0 8px 24px rgba(60,30,10,0.12)" }}
        >
          <p className="mb-2 text-[#2c1810] font-medium">Host&rsquo;s share of ticket money</p>
          <div className="mb-2 flex flex-wrap gap-1">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                disabled={saving}
                onClick={() => save(p)}
                className="px-2 py-1 rounded-md font-medium transition-colors disabled:opacity-50"
                style={
                  own === p
                    ? { background: "#ff914d", color: "#fff", border: "1px solid #ff914d" }
                    : { background: "#faf6f2", color: "#2c1810", border: "1px solid #e8ddd3" }
                }
              >
                {p === 0 ? "0 · ours" : `${p}%`}
              </button>
            ))}
          </div>
          <form
            className="mb-2 flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              if (custom !== "") save(Number(custom));
            }}
          >
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="Other %"
              className="w-20 rounded-md px-2 py-1 text-[12px] text-[#2c1810] outline-none"
              style={{ background: "#faf6f2", border: "1px solid #e8ddd3" }}
            />
            <button
              type="submit"
              disabled={saving || custom === ""}
              className="px-2 py-1 rounded-md font-medium disabled:opacity-40"
              style={{ background: "#2c1810", color: "#fff" }}
            >
              Set
            </button>
          </form>
          <button
            type="button"
            disabled={saving || own == null}
            onClick={() => save(null)}
            className="text-[11px] text-[#9a7a62] underline underline-offset-2 disabled:no-underline disabled:opacity-60"
          >
            {own == null ? `Using the default (${defaultPct ?? 70}%)` : `Back to the default (${defaultPct ?? 70}%)`}
          </button>
          {error && <p className="mt-2 text-[11px] text-[#c0392b]">{error}</p>}
        </div>,
        document.body,
      )}
    </span>
  );
}
