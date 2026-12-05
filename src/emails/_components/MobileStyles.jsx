// Mobile tightening for every Mama email.
// ─────────────────────────────────────────────
// Emails are laid out with inline styles for a ~600px desktop column. On a
// phone (≈360–430px wide) the stacked outer gutter + card padding ate ~50px a
// side and squeezed the text into the middle. These rules kick in under 600px
// and win over the inline styles via !important.
//
// Supported by Apple Mail / iOS Mail, Gmail (web + apps), Outlook iOS/Android,
// Samsung Mail. Clients that ignore <style> just keep the desktop spacing.
//
// Use: put <MobileStyles /> inside <Head>, then add the classes below.
//   m-outer  outer page gutter        → 16px top, 8px sides
//   m-bleed  outer gutter, edge-to-edge (dark shells) → 0
//   m-card   main content padding     → 24px / 18px
//   m-px     a row with wide side padding (44px) → 20px sides
//   m-px-sm  a row with medium side padding      → 12px sides
//   m-full   fixed-width table        → 100% wide

export const MOBILE_CSS = `
@media only screen and (max-width: 600px) {
  .m-outer { padding-top: 16px !important; padding-left: 8px !important; padding-right: 8px !important; padding-bottom: 28px !important; }
  .m-bleed { padding: 0 !important; }
  .m-card { padding: 24px 18px !important; }
  .m-px { padding-left: 20px !important; padding-right: 20px !important; }
  .m-px-sm { padding-left: 12px !important; padding-right: 12px !important; }
  .m-full { width: 100% !important; max-width: 100% !important; }
}
`;

export default function MobileStyles() {
  return <style dangerouslySetInnerHTML={{ __html: MOBILE_CSS }} />;
}
