"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import {
  PageHeader,
  cardClass,
  secondaryButton,
  smallButton,
} from "@/components/shared/crud-ui";
import {
  flushOutbox,
  listOutbox,
  onOutboxChange,
  removeFromOutbox,
  type OutboxItem,
} from "@/lib/offline/outbox";
import type { RootState } from "@/Redux/store";
import {
  CheckCircle2,
  CloudUpload,
  Loader2,
  TriangleAlert,
  WifiOff,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";

// Dashboard → Waiting to sync: actions made without internet
export default function OutboxPage() {
  const { t } = useLang();
  const token = useSelector((state: RootState) => state.auth?.token ?? null);
  const userId = useSelector(
    (state: RootState) =>
      (state.auth?.user as { id?: string } | null)?.id ?? null,
  );

  const [items, setItems] = useState<OutboxItem[]>([]);
  const [sending, setSending] = useState(false);
  const [online, setOnline] = useState(true);

  const refresh = useCallback(() => listOutbox().then(setItems), []);

  useEffect(() => {
    void refresh();
    setOnline(navigator.onLine);
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    const stop = onOutboxChange(() => void refresh());
    return () => {
      stop();
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [refresh]);

  const sendNow = async () => {
    setSending(true);
    const result = await flushOutbox(
      () => token,
      () => userId,
    );
    setSending(false);

    if (result.sent)
      toast.success(t(`${result.sent} sent`, `${result.sent} envoyée(s)`));
    if (result.failed)
      toast.error(
        t(
          `${result.failed} refused by the server`,
          `${result.failed} refusée(s) par le serveur`,
        ),
      );
    if (!result.sent && !result.failed && result.left) {
      toast(
        t("Still waiting for the connection.", "En attente de la connexion."),
        { icon: "⏳" },
      );
    }
  };

  const waiting = items.filter((item) => !item.error);
  const refused = items.filter((item) => item.error);

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          icon={<CloudUpload size={15} />}
          eyebrow={t("Offline", "Hors ligne")}
          title={t("Waiting to sync", "En attente d'envoi")}
          subtitle={t(
            "Actions made without internet (scans, quote requests...). They are sent automatically when the connection comes back.",
            "Actions faites sans internet (scans, demandes de cotation...). Elles sont envoyées automatiquement au retour de la connexion.",
          )}
          stat={{ label: t("Waiting", "En attente"), value: waiting.length }}
          actions={
            <button
              type="button"
              onClick={() => void sendNow()}
              disabled={sending || !online || !waiting.length}
              className={secondaryButton}
            >
              {sending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <CloudUpload size={16} />
              )}
              {t("Send now", "Envoyer maintenant")}
            </button>
          }
        />

        {!online && (
          <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-800">
            <WifiOff size={18} />
            {t(
              "You are offline. Everything below is kept safely on this device.",
              "Vous êtes hors ligne. Tout ce qui suit est gardé sur cet appareil.",
            )}
          </div>
        )}

        <div className={cardClass}>
          {items.length === 0 ? (
            <div className="flex flex-col items-center py-14 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={26} />
              </span>
              <p className="mt-3 font-semibold text-slate-700">
                {t("Everything is sent", "Tout est envoyé")}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {t(
                  "Nothing is waiting on this device.",
                  "Rien n'attend sur cet appareil.",
                )}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="whitespace-nowrap px-4 py-3.5">
                      {t("Action", "Action")}
                    </th>
                    <th className="whitespace-nowrap px-4 py-3.5">
                      {t("Made", "Faite le")}
                    </th>
                    <th className="whitespace-nowrap px-4 py-3.5">
                      {t("Status", "Statut")}
                    </th>
                    <th className="whitespace-nowrap px-4 py-3.5 text-right">
                      {t("Actions", "Actions")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...refused, ...waiting].map((item) => (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-blue-50/40"
                    >
                      <td className="px-4 py-4">
                        <p className="font-semibold text-slate-800">
                          {item.label}
                        </p>
                        <p className="text-xs text-slate-400">
                          {item.method} {item.url}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {new Date(item.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-4">
                        {item.error ? (
                          <span className="inline-flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">
                            <TriangleAlert
                              size={13}
                              className="mt-px shrink-0"
                            />
                            {item.error}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                            {t("Waiting", "En attente")}
                            {item.attempts ? ` · ${item.attempts}×` : ""}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => void removeFromOutbox(item.id)}
                          className={`${smallButton} bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100 hover:bg-rose-600 hover:text-white hover:ring-rose-600`}
                        >
                          {t("Discard", "Supprimer")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
