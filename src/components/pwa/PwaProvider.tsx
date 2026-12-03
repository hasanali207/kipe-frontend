"use client";

// =====================================================================
// Offline support for the whole app (mounted once in app/layout.tsx):
//  - registers the service worker (public/sw.js)
//  - shows "offline / back online" and "new version" messages
//  - sends the outbox (actions made offline) when the connection comes back
//  - offers "Install the app" on the dashboard
// =====================================================================

import { useLang } from "@/components/Homepages/LanguageProvider";
import { flushOutbox, listOutbox, onOutboxChange } from "@/lib/offline/outbox";
import type { RootState } from "@/Redux/store";
import {
  CloudUpload,
  Download,
  RefreshCw,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// In development the service worker is off (it would cache code you are editing).
// Set NEXT_PUBLIC_ENABLE_SW=true to test it with `next dev`.
const SW_ENABLED =
  process.env.NODE_ENV === "production" ||
  process.env.NEXT_PUBLIC_ENABLE_SW === "true";

const INSTALL_DISMISSED = "kipe-otime:install-dismissed";

export default function PwaProvider() {
  const { t } = useLang();
  const pathname = usePathname() ?? "/";

  const token = useSelector((state: RootState) => state.auth?.token ?? null);
  const userId = useSelector(
    (state: RootState) =>
      (state.auth?.user as { id?: string } | null)?.id ?? null,
  );

  const tokenRef = useRef(token);
  const userRef = useRef(userId);
  tokenRef.current = token;
  userRef.current = userId;

  const [online, setOnline] = useState(true);
  const [showBack, setShowBack] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [installHidden, setInstallHidden] = useState(true);

  // ---------- send what was saved offline ----------
  const flush = useCallback(async () => {
    const pending = (await listOutbox()).filter((item) => !item.error);
    if (!pending.length) return;

    const result = await flushOutbox(
      () => tokenRef.current,
      () => userRef.current,
    );

    if (result.sent > 0) {
      toast.success(
        t(
          `${result.sent} action(s) made offline were sent.`,
          `${result.sent} action(s) faite(s) hors ligne envoyée(s).`,
        ),
        { icon: "☁️" },
      );
    }

    if (result.failed > 0) {
      toast.error(
        t(
          `${result.failed} offline action(s) were refused. See "Waiting to sync" in the dashboard.`,
          `${result.failed} action(s) hors ligne refusée(s). Voir « En attente de synchronisation » dans le tableau de bord.`,
        ),
      );
    }
  }, [t]);

  // ---------- service worker ----------
  useEffect(() => {
    if (!SW_ENABLED || !("serviceWorker" in navigator)) return;

    let reloading = false;

    const onControllerChange = () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "FLUSH_OUTBOX") void flush();
    };

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => {
        if (registration.waiting && navigator.serviceWorker.controller)
          setWaiting(registration.waiting);

        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            if (
              worker.state === "installed" &&
              navigator.serviceWorker.controller
            )
              setWaiting(worker);
          });
        });

        // look for a new version every 30 minutes
        const timer = window.setInterval(
          () => registration.update().catch(() => undefined),
          30 * 60 * 1000,
        );
        return () => window.clearInterval(timer);
      })
      .catch((error) =>
        console.warn("[pwa] service worker not registered:", error),
      );

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      onControllerChange,
    );
    navigator.serviceWorker.addEventListener("message", onMessage);

    return () => {
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        onControllerChange,
      );
      navigator.serviceWorker.removeEventListener("message", onMessage);
    };
  }, [flush]);

  // ---------- online / offline ----------
  useEffect(() => {
    setOnline(navigator.onLine);

    let hideTimer: number | undefined;

    const goOnline = () => {
      setOnline(true);
      setShowBack(true);
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setShowBack(false), 4000);
      void flush();
    };

    const goOffline = () => {
      setOnline(false);
      setShowBack(false);
    };

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    // something may be waiting from last time
    if (navigator.onLine) void flush();

    // retry every minute while things are waiting (e.g. the server was down)
    const retry = window.setInterval(() => {
      if (navigator.onLine) void flush();
    }, 60 * 1000);

    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      window.clearInterval(retry);
      window.clearTimeout(hideTimer);
    };
  }, [flush]);

  // after login, send that person's waiting actions
  useEffect(() => {
    if (token && navigator.onLine) void flush();
  }, [token, flush]);

  // keep the outbox listener alive so badges elsewhere update (no UI here)
  useEffect(() => onOutboxChange(() => undefined), []);

  // ---------- install the app ----------
  useEffect(() => {
    try {
      setInstallHidden(localStorage.getItem(INSTALL_DISMISSED) === "1");
    } catch {
      setInstallHidden(false);
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
    };

    const onInstalled = () => setInstallEvent(null);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice.catch(() => undefined);
    setInstallEvent(null);
  };

  const dismissInstall = () => {
    setInstallHidden(true);
    try {
      localStorage.setItem(INSTALL_DISMISSED, "1");
    } catch {
      // private mode
    }
  };

  const showInstall =
    !!installEvent && !installHidden && pathname.startsWith("/dashboard");

  return (
    <div className="pointer-events-none fixed bottom-4 left-4 z-[200] flex max-w-[calc(100vw-2rem)] flex-col items-start gap-2 print:hidden">
      {!online && (
        <div
          role="status"
          className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-amber-200 bg-white px-4 py-3 shadow-[0_15px_40px_rgba(15,40,80,0.18)]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
            <WifiOff size={18} />
          </span>
          <span className="text-sm">
            <span className="block font-bold text-[#0a1a44]">
              {t("You are offline", "Vous êtes hors ligne")}
            </span>
            <span className="block text-xs text-slate-500">
              {t(
                "Saved pages still work. Your actions will be sent later.",
                "Les pages enregistrées fonctionnent. Vos actions seront envoyées plus tard.",
              )}
            </span>
          </span>
        </div>
      )}

      {online && showBack && (
        <div
          role="status"
          className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-emerald-200 bg-white px-4 py-3 shadow-[0_15px_40px_rgba(15,40,80,0.18)]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Wifi size={18} />
          </span>
          <span className="text-sm font-bold text-[#0a1a44]">
            {t("Back online", "De nouveau en ligne")}
          </span>
          <CloudUpload size={16} className="text-emerald-500" />
        </div>
      )}

      {waiting && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-pink-200 bg-white px-4 py-3 shadow-[0_15px_40px_rgba(15,40,80,0.18)]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pink-50 text-[#e5007d]">
            <RefreshCw size={17} />
          </span>
          <span className="text-sm font-bold text-[#0a1a44]">
            {t("A new version is ready", "Une nouvelle version est prête")}
          </span>
          <button
            type="button"
            onClick={() => waiting.postMessage({ type: "SKIP_WAITING" })}
            className="rounded-full bg-[#e5007d] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#0a1a44]"
          >
            {t("Update", "Mettre à jour")}
          </button>
        </div>
      )}

      {showInstall && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-pink-200 bg-white py-2.5 pl-3 pr-2 shadow-[0_15px_40px_rgba(15,40,80,0.18)]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#e5007d] to-[#ff3d9e] text-white">
            <Download size={17} />
          </span>
          <span className="text-sm">
            <span className="block font-bold text-[#0a1a44]">
              {t("Install KIPE O-TIME", "Installer KIPE O-TIME")}
            </span>
            <span className="block text-xs text-slate-500">
              {t(
                "Faster, and works offline",
                "Plus rapide, et fonctionne hors ligne",
              )}
            </span>
          </span>
          <button
            type="button"
            onClick={() => void install()}
            className="rounded-full bg-[#e5007d] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#0a1a44]"
          >
            {t("Install", "Installer")}
          </button>
          <button
            type="button"
            onClick={dismissInstall}
            aria-label={t("Close", "Fermer")}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
