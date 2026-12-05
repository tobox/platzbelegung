"use client";
/* eslint-disable @next/next/no-img-element -- Bilder werden beim Hochladen bereits verkleinert */

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

interface Props {
  teamId: number;
  teamName: string;
  photo: { large: string; small: string; width: number; height: number } | null;
  canEdit: boolean;
}

/** Teamfoto anzeigen und (für Trainer des Teams) hochladen, ersetzen oder löschen. Mobile first. */
export function TeamPhoto({ teamId, teamName, photo, canEdit }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const choose = (f: File | undefined) => {
    setError(null);
    if (preview) URL.revokeObjectURL(preview);
    setFile(f ?? null);
    setPreview(f ? URL.createObjectURL(f) : null);
  };
  const reset = () => {
    choose(undefined);
    setConsent(false);
    setEditing(false);
    if (input.current) input.current.value = "";
  };

  const upload = () => {
    if (!file || !consent) return;
    const fd = new FormData();
    fd.set("teamId", String(teamId));
    fd.set("consent", "1");
    fd.set("foto", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/teamfoto");
    xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      setProgress(null);
      let msg: string | undefined;
      try {
        msg = JSON.parse(xhr.responseText).error;
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) {
        reset();
        router.refresh();
      } else setError(msg ?? (xhr.status === 413 ? "Das Foto ist zu groß (höchstens 30 MB)." : "Hochladen fehlgeschlagen. Bitte erneut versuchen."));
    };
    xhr.onerror = () => {
      setProgress(null);
      setError("Keine Verbindung. Bitte erneut versuchen.");
    };
    setProgress(0);
    xhr.send(fd);
  };

  const remove = async () => {
    if (!confirm("Teamfoto wirklich löschen?")) return;
    const r = await fetch(`/api/teamfoto?teamId=${teamId}`, { method: "DELETE" });
    if (r.ok) router.refresh();
    else setError((await r.json().catch(() => ({}))).error ?? "Löschen fehlgeschlagen.");
  };

  if (!photo && !canEdit) return null;
  const busy = progress !== null;

  return (
    <section className="card overflow-hidden">
      {photo && !preview && (
        <a href={photo.large} target="_blank" rel="noopener" className="block bg-slate-100">
          <img
            src={photo.large}
            alt={`Teamfoto ${teamName}`}
            width={photo.width}
            height={photo.height}
            className="mx-auto h-auto max-h-[70vh] w-full object-contain"
            srcSet={`${photo.small} 800w, ${photo.large} ${photo.width}w`}
            sizes="(max-width: 800px) 100vw, 800px"
          />
        </a>
      )}
      {preview && <img src={preview} alt="Vorschau" className="mx-auto max-h-[60vh] w-full object-contain bg-slate-100" />}

      {canEdit && (
        <div className="space-y-3 p-4">
          {!photo && !editing && !file && <p className="text-sm text-slate-600">Noch kein Teamfoto für diese Saison.</p>}
          <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => choose(e.target.files?.[0])} />

          {!file ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn flex-1 py-3 sm:flex-none sm:py-2" onClick={() => { setEditing(true); input.current?.click(); }}>
                📷 {photo ? "Neues Teamfoto" : "Teamfoto hochladen"}
              </button>
              {photo && (
                <button type="button" className="btn-secondary flex-1 py-3 sm:flex-none sm:py-2" onClick={remove}>
                  Foto löschen
                </button>
              )}
            </div>
          ) : (
            <>
              <label className="flex items-start gap-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
                <input type="checkbox" className="mt-0.5 size-5 shrink-0" checked={consent} onChange={(e) => setConsent(e.target.checked)} disabled={busy} />
                <span>
                  Ich bestätige, dass <strong>alle abgebildeten Personen</strong> – bei Minderjährigen deren <strong>Eltern</strong> – mit der
                  Veröffentlichung dieses Fotos auf dieser Webseite einverstanden sind.
                </span>
              </label>
              {busy && (
                <div className="h-2 w-full overflow-hidden rounded bg-slate-200" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn flex-1 py-3 sm:flex-none sm:py-2" disabled={!consent || busy} onClick={upload}>
                  {busy ? (progress! < 100 ? `Wird hochgeladen … ${progress} %` : "Wird verarbeitet …") : "Hochladen"}
                </button>
                <button type="button" className="btn-secondary flex-1 py-3 sm:flex-none sm:py-2" disabled={busy} onClick={reset}>
                  Abbrechen
                </button>
              </div>
            </>
          )}
          {error && <p className="text-sm text-red-700">{error}</p>}
        </div>
      )}
    </section>
  );
}
