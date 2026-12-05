import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Eigener Build-Ordner möglich, z. B. für Prüf-Builds neben einem laufenden "npm run dev"
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // alte Adressen weiter gültig halten
  async redirects() {
    return [{ source: "/faq", destination: "/neue-spieler", permanent: true }];
  },
  serverExternalPackages: ["better-sqlite3", "@node-rs/argon2", "web-push", "exceljs", "sharp"],
};

export default nextConfig;
