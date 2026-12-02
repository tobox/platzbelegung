"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Auf schmalen Bildschirmen ist „Alle Plätze“ zu breit → ohne Auswahl direkt auf einen Standort wechseln. */
export function MobileDefaultVenue({ href }: { href: string }) {
  const router = useRouter();
  useEffect(() => {
    if (window.matchMedia("(max-width: 639px)").matches) router.replace(href);
  }, [href, router]);
  return null;
}
