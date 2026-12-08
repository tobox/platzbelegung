"use client";

import { useState } from "react";

/** Aktuelle Seite teilen – wichtig in der installierten App, die keine Adresszeile hat. */
export function ShareButton() {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = location.href;
    const title = document.title;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        /* abgebrochen */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Link kopieren:", url);
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      data-umami-event="Seite teilen"
      title="Diese Seite teilen"
      aria-label="Diese Seite teilen"
      className="relative flex size-8 shrink-0 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 hover:border-brand-700 hover:bg-neutral-50 hover:text-brand-700"
    >
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <circle cx="18" cy="5" r="2.6" />
        <circle cx="6" cy="12" r="2.6" />
        <circle cx="18" cy="19" r="2.6" />
        <path d="M8.3 10.8 15.7 6.2M8.3 13.2l7.4 4.6" />
      </svg>
      {copied && (
        <span className="absolute top-full right-0 z-50 mt-1 rounded bg-slate-800 px-2 py-1 text-xs whitespace-nowrap text-white shadow">
          Link kopiert
        </span>
      )}
    </button>
  );
}
