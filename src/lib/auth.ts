import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq, lt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, teamTrainers, users, type User } from "@/db/schema";

const COOKIE = "session";
const MAX_AGE_DAYS = 30;

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

export type SessionUser = Omit<User, "passwordHash"> & { teamIds: number[] };

export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + MAX_AGE_DAYS * 86400_000;
  db.delete(sessions).where(lt(sessions.expiresAt, Date.now())).run();
  db.insert(sessions).values({ id: hashToken(token), userId, expiresAt }).run();
  db.update(users).set({ lastLoginAt: new Date().toISOString() }).where(eq(users.id, userId)).run();
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) db.delete(sessions).where(eq(sessions.id, hashToken(token))).run();
  store.delete(COOKIE);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = db
    .select({ user: users, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.id, hashToken(token)))
    .get();
  if (!row || row.expiresAt < Date.now()) return null;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...user } = row.user;
  const teamIds = db
    .select({ teamId: teamTrainers.teamId })
    .from(teamTrainers)
    .where(eq(teamTrainers.userId, user.id))
    .all()
    .map((r) => r.teamId);
  return { ...user, teamIds };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}

export function invalidateUserSessions(userId: number) {
  db.delete(sessions).where(eq(sessions.userId, userId)).run();
}
