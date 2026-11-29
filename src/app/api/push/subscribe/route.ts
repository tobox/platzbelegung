import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

/** Gerät für Push anmelden (POST) oder abmelden (DELETE). */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Bitte anmelden." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { endpoint?: string; keys?: { p256dh?: string; auth?: string } } | null;
  const endpoint = body?.endpoint;
  const p256dh = body?.keys?.p256dh;
  const auth = body?.keys?.auth;
  if (!endpoint || !/^https:\/\//.test(endpoint) || !p256dh || !auth || endpoint.length > 1000) {
    return Response.json({ error: "Ungültige Anmeldung." }, { status: 400 });
  }
  const values = { userId: user.id, endpoint, p256dh, auth, userAgent: req.headers.get("user-agent")?.slice(0, 200) ?? null };
  db.insert(pushSubscriptions)
    .values(values)
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: values })
    .run();
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Bitte anmelden." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { endpoint?: string } | null;
  if (body?.endpoint) db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, body.endpoint)).run();
  return Response.json({ ok: true });
}
