"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { NavGroup } from "@/lib/nav";

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

/** längster passender Menüeintrag (damit /hallen nicht auch bei /hallen/weihnachten markiert ist) */
const best = (path: string, items: readonly (readonly [string, string])[]) =>
  items.map(([h]) => h).filter((h) => isActive(path, h)).sort((a, b) => b.length - a.length)[0];

export function MainNav({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  const [open, setOpen] = useState<number | null>(null);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => setOpen(null), [path]);
  useEffect(() => {
    if (open === null) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const btn = (active: boolean) =>
    `flex flex-1 items-center justify-center gap-0.5 px-1 py-2.5 text-[13px] font-medium whitespace-nowrap text-white/90 hover:bg-brand-800 hover:text-white sm:flex-none sm:px-3 sm:text-sm sm:tracking-wide sm:uppercase ${
      active ? "bg-brand-800 text-white" : ""
    }`;

  return (
    <nav ref={ref} className="relative z-50 bg-brand-700">
      <div className="mx-auto flex max-w-[1600px] sm:gap-0.5 sm:px-2">
        {groups.map((g, i) => {
          const active = g.href ? isActive(path, g.href) : !!g.items?.some(([h]) => isActive(path, h));
          const label = (
            <>
              <span className="sm:hidden">{g.short ?? g.label}</span>
              <span className="hidden sm:inline">{g.label}</span>
            </>
          );
          if (g.href) return <Link key={g.label} href={g.href} className={btn(active)}>{label}</Link>;
          return (
            <div key={g.label} className="flex flex-1 sm:relative sm:flex-none">
              <button
                type="button"
                className={btn(active || open === i)}
                aria-expanded={open === i}
                aria-haspopup="menu"
                onClick={() => setOpen(open === i ? null : i)}
              >
                {label}
                <span className={`text-[10px] transition-transform ${open === i ? "rotate-180" : ""}`} aria-hidden>▾</span>
              </button>
              {open === i && (
                <div role="menu" className="absolute inset-x-0 top-full z-50 border-b border-slate-200 bg-white py-1 shadow-lg sm:inset-x-auto sm:left-0 sm:min-w-56 sm:rounded-b-md sm:border">
                  {g.items!.map(([href, text]) => (
                    <Link
                      key={href}
                      role="menuitem"
                      href={href}
                      onClick={() => setOpen(null)}
                      className={`block px-4 py-3 text-[15px] sm:py-2 sm:text-sm ${
                        best(path, g.items!) === href ? "bg-brand-700/10 font-semibold text-brand-700" : "text-slate-800 hover:bg-slate-100"
                      }`}
                    >
                      {text}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
