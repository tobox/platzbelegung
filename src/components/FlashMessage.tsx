"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Zeigt die Meldung bei der zuletzt bearbeiteten Zeile (URL-Anker), sonst oben auf der Seite. */
export function FlashMessage({ ok, fehler }: { ok?: string; fehler?: string }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const row = id ? document.getElementById(id) : null;
    if (row) {
      const cell = (row.querySelector("td:last-child") as HTMLElement | null) ?? row;
      const box = document.createElement("div");
      cell.appendChild(box);
      row.classList.add(fehler ? "flash-row-error" : "flash-row-ok");
      row.scrollIntoView({ block: "center" });
      setTarget(box);
      const t = setTimeout(() => row.classList.remove("flash-row-ok", "flash-row-error"), 2500);
      return () => {
        clearTimeout(t);
        box.remove();
      };
    }
    setChecked(true);
  }, [ok, fehler]);

  // Startpasswort in der Meldung → Button zum Kopieren
  const pw = ok?.match(/Startpasswort(?: für ([^(:]+?))?(?: \(([^)\s]+)\))?: (\S+?)(?=\s|$)/);
  const password = pw?.[3];
  const share = async () => {
    const first = pw?.[1]?.trim().split(/\s+/)[0];
    const url = `${window.location.origin}/login`;
    const text = [
      `Hallo${first ? ` ${first}` : ""},`,
      `hier dein Zugang für „Fußball in Bensheim“:`,
      url,
      pw?.[2] ? `E-Mail: ${pw[2]}` : "",
      `Startpasswort: ${password}`,
      `Bitte nach der ersten Anmeldung ein eigenes Passwort festlegen.`,
    ].filter(Boolean).join("\n");
    if (navigator.share) {
      try { await navigator.share({ text }); } catch { /* abgebrochen */ }
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    }
  };
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password!);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Passwort kopieren:", password);
    }
  };

  const box = (inline: boolean) => (
    <div
      role="status"
      className={`${inline ? "mt-1.5 text-left whitespace-normal" : "mb-4"} rounded-md border px-3 py-2 text-sm ${
        fehler ? "border-red-200 bg-red-50 text-red-800" : "border-green-200 bg-green-50 text-green-800"
      }`}
    >
      {fehler ? "⚠ " : "✓ "}
      {fehler ?? ok}
      {password && !fehler && (
        <button type="button" onClick={copy} className="ml-2 rounded border border-green-300 bg-white px-2 py-0.5 text-xs font-medium text-green-800 hover:bg-green-100">
          {copied ? "✓ kopiert" : "📋 Passwort kopieren"}
        </button>
      )}
      {password && !fehler && (
        <button type="button" onClick={share} className="ml-2 rounded border border-green-300 bg-white px-2 py-0.5 text-xs font-medium text-green-800 hover:bg-green-100">
          📤 Zugangsdaten teilen (WhatsApp …)
        </button>
      )}
    </div>
  );

  if (target) return createPortal(box(true), target);
  // Vor dem Prüfen des Ankers nichts anzeigen, damit die Meldung nicht kurz oben aufblitzt
  return checked ? box(false) : null;
}
