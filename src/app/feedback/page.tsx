import { MarkdownPage } from "@/components/MarkdownPage";

export const metadata = { title: "Feedback" };

/** Inhalt: src/content/feedback.md */
export default function FeedbackPage() {
  return <MarkdownPage file="feedback.md" />;
}
