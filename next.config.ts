import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Eigener Build-Ordner möglich, z. B. für Prüf-Builds neben einem laufenden "npm run dev"
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: ["better-sqlite3", "@node-rs/argon2", "web-push", "exceljs"],
};

export default nextConfig;
