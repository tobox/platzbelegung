import { MarkdownPage } from "@/components/MarkdownPage";
import { pageDescription } from "@/lib/site";

export const metadata = { title: "Feedback", description: pageDescription("/feedback") };

/** Inhalt: src/content/feedback.md */
export default function FeedbackPage() {
  return <MarkdownPage file="feedback.md" />;
}
