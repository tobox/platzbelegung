import { redirect } from "next/navigation";
import { MarkdownPage } from "@/components/MarkdownPage";
import { requireUser } from "@/lib/auth";
import { canApprove } from "@/lib/reservations";

export const metadata = { title: "Position zu Spielerwechseln" };

/** Inhalt: src/content/position-zu-spielerwechseln.md – vorerst nur mit Berechtigung „Reservierungen“ (und für Admins) */
export default async function SpielerwechselPage() {
  const user = await requireUser();
  if (!canApprove(user)) redirect("/");
  return <MarkdownPage file="position-zu-spielerwechseln.md" />;
}
