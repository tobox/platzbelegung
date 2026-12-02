import { MarkdownPage } from "@/components/MarkdownPage";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Hilfe für Trainer" };

/** Inhalt: src/content/trainer-hilfe.md */
export default async function TrainerHilfePage() {
  await requireUser();
  return <MarkdownPage file="trainer-hilfe.md" />;
}
