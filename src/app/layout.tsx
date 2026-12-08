import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { OPERATOR } from "@/lib/legal";
import { RegisterSW } from "@/components/RegisterSW";
import { MainNav } from "@/components/MainNav";
import { ShareButton } from "@/components/ShareButton";
import { mainNav } from "@/lib/nav";
import { themeFor, themeStyle } from "@/lib/clubTheme";
import { canUseReservations } from "@/lib/reservations";
import { db } from "@/db";
import { clubs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { JsonLd } from "@/components/JsonLd";
import { Analytics } from "@/components/Analytics";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: { type: "website", locale: "de_DE", siteName: SITE_NAME },
  icons: { icon: "/logo-tsv-auerbach.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Fußball Bensheim", statusBarStyle: "default" },
};

async function currentTheme() {
  const user = await getCurrentUser();
  const club = user?.clubId ? db.select({ shortName: clubs.shortName }).from(clubs).where(eq(clubs.id, user.clubId)).get() : undefined;
  return { user, theme: themeFor(club?.shortName) };
}

export async function generateViewport(): Promise<Viewport> {
  const { theme } = await currentTheme();
  return { width: "device-width", initialScale: 1, themeColor: theme.brand[700] };
}

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { user, theme } = await currentTheme();
  return (
    // suppressHydrationWarning: Browser-Erweiterungen setzen oft eigene Klassen auf <html>
    <html lang="de" suppressHydrationWarning style={themeStyle(theme) as React.CSSProperties}>
      <body className="flex min-h-screen flex-col">
        <RegisterSW />
        <Analytics loggedIn={!!user} />
        <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL, inLanguage: "de-DE", description: SITE_DESCRIPTION }} />
        <header className="border-t-4 border-[var(--color-accent)] bg-white shadow-sm">
          <div className="mx-auto flex max-w-[1600px] items-center gap-x-2 px-3 sm:px-4 py-1.5 sm:gap-x-6 sm:py-2">
            <Link href="/" className="flex items-center gap-3">
              <Image src={theme.logo} alt={theme.alt} width={44} height={50} priority unoptimized className="h-9 w-auto sm:h-12" />
              <span className="leading-tight">
                <span className="block text-[14px] font-bold tracking-tight whitespace-nowrap text-brand-700 uppercase sm:text-lg">
                  Fußball in Bensheim
                  <span className="relative -top-2 ml-1 inline-block rounded-md rounded-bl-none bg-amber-400 px-1.5 py-px align-middle text-[10px] font-bold tracking-normal text-slate-900 normal-case shadow-sm sm:text-[11px]">
                    Beta
                  </span>
                </span>
              </span>
            </Link>
            <div className="ml-auto flex items-center gap-2 text-sm">
              <ShareButton />
              {user ? (
                <>
                  <Link
                    href="/konto"
                    title="Mein Konto: Benachrichtigungen, Telefonnummer, Passwort"
                    className="flex items-center gap-2 rounded-full border border-neutral-300 p-0.5 sm:pr-3 text-neutral-800 hover:border-brand-700 hover:bg-neutral-50"
                  >
                    <span className="flex size-7 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white" aria-hidden>
                      {user.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
                    </span>
                    <span className="hidden leading-tight sm:block">
                      <span className="block max-w-24 truncate font-medium sm:max-w-40">{user.name.trim().split(/\s+/)[0]}</span>
                      <span className="block text-[10px] text-neutral-500">Mein Konto ⚙</span>
                    </span>
                  </Link>
                </>
              ) : (
                <Link
                  href="/login"
                  aria-label="Anmelden"
                  className="flex size-8 items-center justify-center rounded-full bg-brand-700 font-medium whitespace-nowrap text-white hover:bg-brand-800 sm:size-auto sm:rounded sm:px-3 sm:py-1.5"
                >
                  <svg viewBox="0 0 24 24" className="size-[18px] sm:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
                  </svg>
                  <span className="hidden sm:inline">Anmelden</span>
                </Link>
              )}
            </div>
          </div>
          <MainNav groups={mainNav(user, { reservations: canUseReservations(db, user) })} />
        </header>
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5">{children}</main>
        <footer className="mt-8 bg-ink text-sm text-neutral-300">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-4">
            <span>
              © {new Date().getFullYear()} {OPERATOR.name} · Fußball in Bensheim – Belegungsplan für JFV Bensheim/Auerbach, TSV Auerbach, FC 07 Bensheim, FC Italia und FSG Bensheim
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
