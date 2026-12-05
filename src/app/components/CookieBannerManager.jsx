"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useCookieConsent } from "@/providers/CookieConsentProvider";
import CookieConsentBanner from "./CookieConsentBanner";

export default function CookieBannerManager() {
  const pathname = usePathname();
  const { checkShouldShowBanner } = useCookieConsent();

  useEffect(() => {
    checkShouldShowBanner(pathname);
  }, [pathname, checkShouldShowBanner]);

  // The booking journey is full-screen below lg, and the banner sat over its
  // buttons (Victor, 5 Dec 2026). It is hidden there, as the nav, footer and
  // chat are; it shows on the next page. Nothing optional loads without consent.
  if (pathname?.startsWith("/restaurant/book")) {
    return (
      <div className="max-lg:hidden">
        <CookieConsentBanner />
      </div>
    );
  }
  return <CookieConsentBanner />;
}
