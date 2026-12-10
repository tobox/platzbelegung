import { MarkdownPage } from "@/components/MarkdownPage";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Leitfaden für Trainer" };

/** Inhalt: src/content/trainer-leitfaden.md */
export default async function TrainerLeitfadenPage() {
  await requireUser();
  return <MarkdownPage file="trainer-leitfaden.md" />;
}
