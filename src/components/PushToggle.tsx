"use client";
import { useEffect, useState } from "react";

type State = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on" | "busy";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function sameKey(key: ArrayBuffer | null, publicKey: string) {
  if (!key) return true;
  const a = new Uint8Array(key);
  const b = urlBase64ToUint8Array(publicKey);
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

async function saveOnServer(sub: PushSubscription) {
  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(sub.toJSON()),
  });
  if (!res.ok) {
    const msg = (await res.json().catch(() => ({}))).error;
    throw new Error(`Gerät konnte nicht gespeichert werden (${res.status}${msg ? `: ${msg}` : ""}).`);
  }
}

/** Push auf diesem Gerät ein-/ausschalten. */
export function PushToggle({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<State>("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setState(ios && !standalone ? "ios-install" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.register("/sw.js");
      let sub = await reg.pushManager.getSubscription();
      // Mit anderem Schlüssel angemeldet (z. B. Schlüssel gewechselt)? Dann neu anmelden lassen.
      if (sub && !sameKey(sub.options.applicationServerKey, publicKey)) {
        await sub.unsubscribe().catch(() => {});
        sub = null;
      }
      if (!sub) return setState("off");
      // Anmeldung bei jedem Besuch mit dem Server abgleichen
      await saveOnServer(sub);
      setState("on");
    })().catch((e) => {
      setError((e as Error).message);
      setState("off");
    });
  }, [publicKey]);

  async function enable() {
    setError(null);
    setState("busy");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "denied" : "off");
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) }));
      await saveOnServer(sub);
      setState("on");
    } catch (e) {
      setError((e as Error).message);
      setState("off");
    }
  }

  async function disable() {
    setState("busy");
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await fetch("/api/push/subscribe", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
    setState("off");
  }

  return (
    <div className="space-y-2 text-sm">
      {state === "loading" && <p className="text-slate-500">Prüfe Gerät …</p>}
      {state === "unsupported" && <p className="text-slate-600">Dieser Browser unterstützt keine Push-Benachrichtigungen.</p>}
      {state === "ios-install" && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-amber-900">
          Auf dem iPhone/iPad: Seite zuerst über <b>Teilen → „Zum Home-Bildschirm“</b> hinzufügen, dann die App vom Home-Bildschirm öffnen
          und hier Benachrichtigungen aktivieren (ab iOS 16.4).
        </p>
      )}
      {state === "denied" && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-red-800">
          Benachrichtigungen sind für diese Seite blockiert. Bitte in den Browser- bzw. Handy-Einstellungen erlauben.
        </p>
      )}
      {(state === "off" || state === "busy") && (
        <button type="button" className="btn" onClick={enable} disabled={state === "busy"}>
          🔔 Benachrichtigungen auf diesem Gerät aktivieren
        </button>
      )}
      {state === "on" && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-green-100 px-2 py-1 text-green-800">✓ Auf diesem Gerät aktiv</span>
          <button type="button" className="btn-secondary btn-sm" onClick={disable}>Deaktivieren</button>
        </div>
      )}
      {error && <p className="text-red-700">{error}</p>}
    </div>
  );
}
