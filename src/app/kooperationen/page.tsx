import { MarkdownPage } from "@/components/MarkdownPage";
import { pageDescription } from "@/lib/site";

export const metadata = { title: "Kooperationen", description: pageDescription("/kooperationen") };

/** Inhalt: src/content/kooperationen.md */
export default function KooperationenPage() {
  return <MarkdownPage file="kooperationen.md" />;
}
