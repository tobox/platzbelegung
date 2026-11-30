import { ReservationsView } from "@/components/reservations/ReservationsView";
import type { SP } from "@/lib/searchParams";

export const metadata = { title: "Reservierungen" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return <ReservationsView searchParams={searchParams} kind="alle" />;
}
