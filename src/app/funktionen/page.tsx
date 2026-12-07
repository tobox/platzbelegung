import { MarkdownPage } from "@/components/MarkdownPage";
import { pageDescription } from "@/lib/site";

export const metadata = { title: "So funktioniert's", description: pageDescription("/funktionen") };

/** Inhalt: src/content/funktionen.md */
export default function FunktionenPage() {
  return <MarkdownPage file="funktionen.md" />;
}
