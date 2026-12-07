import { redirect } from "next/navigation";
import { WeeklyPlan } from "@/components/WeeklyPlan";
import { requireUser } from "@/lib/auth";
import { canManageHalls } from "@/lib/permissions";
import type { SP } from "@/lib/searchParams";

export const metadata = { title: "Hallen-Wochenplan" };

/** Hallenzeiten bearbeiten – für Admins und Benutzer mit Berechtigung „Hallenadmin“ */
export default async function HallWeeklyPlanPage({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  if (!canManageHalls(user)) redirect("/hallen");
  return <WeeklyPlan searchParams={searchParams} basePath="/hallen/wochenplan" hallsOnly />;
}
