import { WeekView } from "@/components/WeekView";
import type { SP } from "@/lib/searchParams";

export default function WeekPage({ searchParams }: { searchParams: SP }) {
  return <WeekView searchParams={searchParams} mode="plaetze" />;
}
