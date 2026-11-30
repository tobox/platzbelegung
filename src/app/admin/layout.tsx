import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_LINKS as LINKS } from "@/lib/nav";



export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="space-y-4">
      <nav className="hidden flex-wrap gap-1 sm:flex border-b border-slate-200 pb-2">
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
