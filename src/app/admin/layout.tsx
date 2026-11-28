import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

const LINKS = [
  ["/admin", "Übersicht"],
  ["/admin/trainer", "Trainer"],
  ["/admin/teams", "Teams"],
  ["/admin/wochenplan", "Wochenplan"],
  ["/admin/saisons", "Saisons & Sperrzeiten"],
  ["/admin/plaetze", "Plätze"],
  ["/admin/spiele", "Spiele & Import"],
  ["/admin/vereine", "Vereine"],
] as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap gap-1 border-b border-slate-200 pb-2">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className="rounded-md px-2.5 py-1.5 text-sm text-slate-600 hover:bg-slate-200/60 hover:text-slate-900">
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
