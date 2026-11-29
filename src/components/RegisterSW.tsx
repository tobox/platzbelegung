"use client";
import { useEffect } from "react";

/** Registriert den Service Worker (Voraussetzung für Installation und Push). */
export function RegisterSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
