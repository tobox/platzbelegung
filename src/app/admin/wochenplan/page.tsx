import { WeeklyPlan } from "@/components/WeeklyPlan";
import type { SP } from "@/lib/searchParams";

export const metadata = { title: "Wochenplan" };

export default async function WeeklyPlanPage({ searchParams }: { searchParams: SP }) {
  return <WeeklyPlan searchParams={searchParams} basePath="/admin/wochenplan" />;
}
