import { MarkdownPage } from "@/components/MarkdownPage";
import { ReservationsView } from "@/components/reservations/ReservationsView";
import type { SP } from "@/lib/searchParams";

export const metadata = { title: "Fußballbus" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return (
    <div className="space-y-5">
      <ReservationsView searchParams={searchParams} kind="bus" />
      <MarkdownPage file="bus.md" />
    </div>
  );
}
