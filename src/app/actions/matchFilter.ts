"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getMasterData } from "@/lib/data";
import { MATCH_CLUB_COOKIE, normalizeMatchClubFilter } from "@/lib/matchClubFilter";

/** Speichert den Vereinsfilter der Spiele-Liste: beim angemeldeten Nutzer und zusätzlich im Cookie (für Besucher). */
export async function setMatchClubFilterAction(value: string) {
  const filter = normalizeMatchClubFilter(value, getMasterData().clubs);
  (await cookies()).set(MATCH_CLUB_COOKIE, filter, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365 * 2,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  const user = await getCurrentUser();
  if (user) db.update(users).set({ matchClubFilter: filter }).where(eq(users.id, user.id)).run();
  revalidatePath("/spiele");
}
