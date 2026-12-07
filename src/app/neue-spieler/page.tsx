import { MarkdownPage } from "@/components/MarkdownPage";
import { pageDescription } from "@/lib/site";

export const metadata = { title: "Neue Spieler / Spielerwechsel", description: pageDescription("/neue-spieler") };

/** Inhalt: src/content/neue-spieler.md */
export default function NeueSpielerPage() {
  return <MarkdownPage file="neue-spieler.md" />;
}
