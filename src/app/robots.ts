import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * Crawler, die Inhalte zum Trainieren von KI-Modellen sammeln – ausgesperrt.
 * KI-Such-Crawler (OAI-SearchBot, PerplexityBot, Claude-SearchBot …) und normale Suchmaschinen sind erlaubt.
 * Google-Extended / Applebot-Extended betreffen nur das KI-Training, nicht die Google- bzw. Apple-Suche.
 */
const AI_TRAINING_BOTS = [
  "GPTBot",
  "ClaudeBot",
  "anthropic-ai",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "meta-externalagent",
  "FacebookBot",
  "Bytespider",
  "cohere-training-data-crawler",
  "Diffbot",
  "omgili",
];

/** nicht öffentliche oder für Suchmaschinen nutzlose Bereiche */
const PRIVATE = [
  "/admin",
  "/trainer",
  "/konto",
  "/login",
  "/api/",
  "/bus",
  "/raeume",
  "/reservierungen",
  "/hallen/wochenplan",
  "/teams/*/kontakt/",
  // Teamfotos zeigen Kinder – nicht in die Bildersuche
  "/teamfotos/",
  // Wochen-/Filteransichten (?datum=…, ?ort=…) wären endlos – nur die Grundseiten indexieren
  "/*?",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Vorschaubild hat eine Kennung als ?-Parameter – ausdrücklich erlauben (längere Regel gewinnt)
      { userAgent: "*", allow: ["/", "/opengraph-image"], disallow: PRIVATE },
      { userAgent: AI_TRAINING_BOTS, disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
