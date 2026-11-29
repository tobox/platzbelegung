import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { OPERATOR } from "@/lib/legal";
import { logoutAction } from "./actions/auth";
import { RegisterSW } from "@/components/RegisterSW";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Platzbelegung Bensheim", template: "%s · Platzbelegung" },
  description: "Platzbelegung für Training und Spiele – JFV, TSV Auerbach, FC 07, FC Italia, FSG Bensheim",
  icons: { icon: "/logo-tsv-auerbach.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Platzbelegung", statusBarStyle: "default" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#cc0001" };

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    // suppressHydrationWarning: Browser-Erweiterungen setzen oft eigene Klassen auf <html>
    <html lang="de" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RegisterSW />
        <header className="border-t-4 border-brand-700 bg-white shadow-sm">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
            <Link href="/" className="flex items-center gap-3">
              <Image src="/logo-tsv-auerbach.png" alt="TSV Rot-Weiß Auerbach 1881" width={44} height={50} priority unoptimized className="h-12 w-auto" />
              <span className="leading-tight">
                <span className="block text-lg font-bold tracking-tight text-brand-700 uppercase">Fußball in Bensheim</span>
              </span>
            </Link>
            <div className="ml-auto flex items-center gap-2 text-sm">
              {user ? (
                <>
                  <Link
                    href="/konto"
                    title="Mein Konto: Benachrichtigungen, Telefonnummer, Passwort"
                    className="flex items-center gap-2 rounded-full border border-neutral-300 py-0.5 pr-3 pl-0.5 text-neutral-800 hover:border-brand-700 hover:bg-neutral-50"
                  >
                    <span className="flex size-7 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white" aria-hidden>
                      {user.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
                    </span>
                    <span className="leading-tight">
                      <span className="block max-w-24 truncate font-medium sm:max-w-40">{user.name.trim().split(/\s+/)[0]}</span>
                      <span className="block text-[10px] text-neutral-500">Mein Konto ⚙</span>
                    </span>
                  </Link>
                  <form action={logoutAction}>
                    <button className="rounded border border-neutral-300 px-2 py-1 text-neutral-700 hover:bg-neutral-100">Abmelden</button>
                  </form>
                </>
              ) : (
                <Link href="/login" className="rounded bg-brand-700 px-3 py-1.5 font-medium text-white hover:bg-brand-800">
                  Anmelden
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
              <NavLink href="/faq">FAQ</NavLink>
              {user && <NavLink href="/trainer">Mein Bereich</NavLink>}
              {user && <NavLink href="/reservierungen">Reservierungen</NavLink>}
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
