/** Logo und Farben der Oberfläche je Stammverein des angemeldeten Nutzers (Standard: TSV). */
export interface ClubTheme {
  logo: string;
  alt: string;
  /** Hauptfarbe (Buttons, Menüleiste) in Abstufungen */
  brand: { 50: string; 100: string; 600: string; 700: string; 800: string; 900: string };
  /** schmaler Balken ganz oben */
  accent: string;
}

const TSV: ClubTheme = {
  logo: "/logo-tsv-auerbach.png",
  alt: "TSV Rot-Weiß Auerbach 1881",
  brand: { 50: "#fff5f5", 100: "#ffe1e1", 600: "#e00a0c", 700: "#cc0001", 800: "#a30001", 900: "#7a0001" },
  accent: "#cc0001",
};

const BLACK = { 50: "#f5f5f5", 100: "#e5e5e5", 600: "#3f3f3f", 700: "#1f1f1f", 800: "#000000", 900: "#000000" };

export const CLUB_THEMES: Record<string, ClubTheme> = {
  TSV,
  JFV: { logo: "/logos/jfv.png", alt: "JFV Bensheim/Auerbach", brand: BLACK, accent: "#1f1f1f" },
  FC07: { logo: "/logos/fc07.png", alt: "FC 07 Bensheim", brand: BLACK, accent: "#1f1f1f" },
  FSG: {
    logo: "/logos/fsg.png",
    alt: "FSG Bensheim",
    brand: { 50: "#eff6ff", 100: "#dbeafe", 600: "#2563eb", 700: "#1e40af", 800: "#1e3a8a", 900: "#172554" },
    accent: "#1e40af",
  },
  Italia: {
    logo: "/logos/italia.png",
    alt: "FC Italia/SKV Amed Bensheim",
    brand: { 50: "#f0fdf4", 100: "#dcfce7", 600: "#16a34a", 700: "#15803d", 800: "#166534", 900: "#14532d" },
    accent: "#dc2626",
  },
  Fehlheim: {
    logo: "/logos/fehlheim.png",
    alt: "VfR Fehlheim",
    brand: { 50: "#f0fdf4", 100: "#dcfce7", 600: "#15803d", 700: "#166534", 800: "#14532d", 900: "#052e16" },
    accent: "#166534",
  },
};

export const themeFor = (clubShort: string | null | undefined): ClubTheme => (clubShort && CLUB_THEMES[clubShort]) || TSV;

/** CSS-Variablen, die die Tailwind-Farben „brand-*“ überschreiben */
export function themeStyle(t: ClubTheme): Record<string, string> {
  return {
    ...Object.fromEntries(Object.entries(t.brand).map(([k, v]) => [`--color-brand-${k}`, v])),
    "--color-accent": t.accent,
  };
}
