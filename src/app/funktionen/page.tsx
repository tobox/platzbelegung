import { MarkdownPage } from "@/components/MarkdownPage";

export const metadata = { title: "So funktioniert's" };

/** Inhalt: src/content/funktionen.md */
export default function FunktionenPage() {
  return <MarkdownPage file="funktionen.md" />;
}
