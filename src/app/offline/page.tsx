"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import { RefreshCw, WifiOff } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

// The service worker shows this page when a page was never opened before and there is no internet.
export default function OfflinePage() {
  const { t } = useLang();
  const [online, setOnline] = useState(false);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f3f8fc] px-5">
      <div className="w-full max-w-md rounded-[28px] border border-white bg-white p-8 text-center shadow-[0_25px_70px_rgba(30,71,116,0.12)]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
          <WifiOff size={30} />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-[#123c68]">
          {online
            ? t("You are back online", "Vous êtes de nouveau en ligne")
            : t("No internet connection", "Pas de connexion internet")}
        </h1>
        <p className="mt-3 text-sm leading-7 text-slate-500">
          {t(
            "This page has not been saved on this device yet. Pages you already opened still work offline, and the actions you make are sent as soon as the connection is back.",
            "Cette page n'est pas encore enregistrée sur cet appareil. Les pages déjà ouvertes fonctionnent hors ligne, et vos actions sont envoyées dès le retour de la connexion.",
          )}
        </p>

        <div className="mt-7 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2384c6] to-[#20a9e8] text-sm font-bold text-white shadow-lg shadow-sky-500/30"
          >
            <RefreshCw size={16} />
            {t("Try again", "Réessayer")}
          </button>
          <Link
            href="/dashboard"
            className="text-sm font-semibold text-[#2384c6] hover:underline"
          >
            {t("Open my dashboard", "Ouvrir mon tableau de bord")}
          </Link>
        </div>
      </div>
    </div>
  );
}
