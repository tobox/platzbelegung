import "server-only";
import { redirect } from "next/navigation";

/** Leitet zurück und hängt eine Meldung an (?ok=… bzw. ?fehler=…). */
export function back(path: string, kind: "ok" | "fehler", message: string): never {
  const url = new URL(path || "/", "http://x");
  url.searchParams.delete("ok");
  url.searchParams.delete("fehler");
  url.searchParams.set(kind, message);
  redirect(url.pathname + url.search + url.hash);
}

export function safeReturnTo(value: FormDataEntryValue | null, fallback: string): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : fallback;
}
