"use client";

// The few pieces the booking form and the group-enquiry sheet both draw with.

export function Eyebrow({ children }) {
  return (
    <div className="flex items-center justify-center gap-3">
      <div className="h-px w-10 bg-gradient-to-r from-transparent to-[#ff914d]/50" />
      <span className="text-xs uppercase tracking-[0.35em] text-[#ff914d]">{children}</span>
      <div className="h-px w-10 bg-gradient-to-l from-transparent to-[#ff914d]/50" />
    </div>
  );
}

// 16px text: anything smaller makes iOS zoom the page when a field is tapped.
export const fieldBase =
  "w-full rounded-xl border border-[#2b1f15]/12 bg-white/75 px-4 text-[16px] text-[#2b1f15] " +
  "placeholder:text-[#2b1f15]/30 transition-colors duration-150 " +
  "hover:border-[#2b1f15]/25 focus:border-[#ff914d] focus:outline-none focus:ring-4 focus:ring-[#ff914d]/15";
export const fieldClass = `h-[52px] ${fieldBase}`;

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#2b1f15]/60">{label}</span>
        {hint ? <span className="text-xs text-[#2b1f15]/40">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

/** A choice: dark when chosen, paper with an orange hover when not. */
export const pillClass = (on) =>
  `border tabular-nums transition-all duration-150 ${
    on
      ? "border-[#2b1f15] bg-[#2b1f15] font-medium text-[#f9f4ec] shadow-[0_6px_16px_-6px_rgba(43,31,21,0.6)]"
      : "border-[#2b1f15]/12 bg-white/60 text-[#2b1f15] hover:border-[#ff914d] hover:bg-[#ff914d]/10"
  }`;
