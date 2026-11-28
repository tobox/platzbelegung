import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { OPERATOR } from "@/lib/legal";
import { logoutAction } from "./actions/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Platzbelegung Bensheim", template: "%s · Platzbelegung" },
  description: "Platzbelegung für Training und Spiele – JFV, TSV Auerbach, FC 07, FC Italia, FSG Bensheim",
  icons: { icon: "/logo-tsv-auerbach.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#cc0001" };

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    // suppressHydrationWarning: Browser-Erweiterungen setzen oft eigene Klassen auf <html>
    <html lang="de" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <header className="border-t-4 border-brand-700 bg-white shadow-sm">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
            <Link href="/" className="flex items-center gap-3">
              <Image src="/logo-tsv-auerbach.png" alt="TSV Rot-Weiß Auerbach 1881" width={44} height={50} priority unoptimized className="h-12 w-auto" />
              <span className="leading-tight">
                <span className="block text-lg font-bold tracking-tight text-brand-700 uppercase">Platzbelegung</span>
                <span className="block text-xs text-neutral-500">Weiherhaus · Berliner Ring · Übungswiese</span>
              </span>
            </Link>
            <div className="ml-auto flex items-center gap-2 text-sm">
              {user ? (
                <>
                  <Link href="/konto" className="rounded px-2 py-1 text-neutral-700 hover:bg-neutral-100">
                    {user.name}
                  </Link>
                  <form action={logoutAction}>
                    <button className="rounded border border-neutral-300 px-2 py-1 text-neutral-700 hover:bg-neutral-100">Abmelden</button>
                  </form>
                </>
              ) : (
                <Link href="/login" className="rounded bg-brand-700 px-3 py-1.5 font-medium text-white hover:bg-brand-800">
                  Trainer-Login
                </Link>
              )}
            </div>
          </div>
          <nav className="bg-brand-700">
            <div className="mx-auto flex max-w-[1600px] flex-wrap gap-0.5 px-2 text-sm font-medium">
              <NavLink href="/">Woche</NavLink>
              <NavLink href="/heute">Heute</NavLink>
              <NavLink href="/spiele">Spiele</NavLink>
              <NavLink href="/teams">Teams</NavLink>
              {user && <NavLink href="/trainer">Mein Bereich</NavLink>}
              {user?.role === "ADMIN" && <NavLink href="/admin">Verwaltung</NavLink>}
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5">{children}</main>
        <footer className="mt-8 bg-ink text-sm text-neutral-300">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-4">
            <span>
              © {new Date().getFullYear()} {OPERATOR.name} · Platzbelegung für JFV Bensheim/Auerbach, TSV Auerbach, FC 07 Bensheim, FC Italia und FSG Bensheim
            </span>
            <nav className="flex gap-4">
              <Link href="/impressum" className="hover:text-white hover:underline">Impressum</Link>
              <Link href="/datenschutz" className="hover:text-white hover:underline">Datenschutz</Link>
              <a href={OPERATOR.website} className="hover:text-white hover:underline" target="_blank" rel="noopener noreferrer">tsv-auerbach.org</a>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="px-3 py-2 text-white/90 uppercase tracking-wide hover:bg-brand-800 hover:text-white">
      {children}
    </Link>
  );
}
