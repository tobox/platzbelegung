import Script from "next/script";
import { SITE_URL } from "@/lib/site";

/**
 * Besucherstatistik mit selbst gehostetem Umami (ohne Cookies, keine Weitergabe an Dritte).
 * Nur aktiv, wenn UMAMI_SCRIPT_URL und UMAMI_WEBSITE_ID gesetzt sind; zählt nur auf der echten Domain.
 * Klicks zählen über das Attribut data-umami-event an Links und Buttons.
 */
export function Analytics({ loggedIn }: { loggedIn: boolean }) {
  const src = process.env.UMAMI_SCRIPT_URL;
  const websiteId = process.env.UMAMI_WEBSITE_ID;
  if (!src || !websiteId) return null;
  return (
    <Script
      src={src}
      strategy="afterInteractive"
      data-website-id={websiteId}
      data-domains={new URL(SITE_URL).hostname}
      data-exclude-hash="true"
      // Angemeldete Trainer getrennt auswertbar, ohne Bezug zur Person
      data-tag={loggedIn ? "angemeldet" : undefined}
    />
  );
}
