"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  Field,
  PageHeader,
  buttonClass,
  cardClass,
  errorMessage,
  inputClass,
  secondaryButton,
} from "@/components/shared/crud-ui";
import {
  ShipmentStatusBadge,
  UPDATABLE_STATUS_OPTIONS,
} from "@/components/shipment/shipment.shared";
import useBranchOptions from "@/components/warehouse-location/useBranchOptions";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { addToOutbox } from "@/lib/offline/outbox";
import type { RootState } from "@/Redux/store";
import { TRACKING_EVENT_BASE_PATH } from "./tracking-event.shared";
import { useLang } from "../Homepages/LanguageProvider";

type LogEntry = {
  id: number;
  time: string;
  code: string;
  success: boolean;
  message: string;
  trackingNumber?: string;
  status?: string;
};

let logCounter = 0;

const nowText = () =>
  new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

// Works with a USB barcode scanner (it types the code and presses Enter) or by typing.
export default function ScanScreen() {
  const { t } = useLang();
  const trackingEventBasePath = useDashboardPath(TRACKING_EVENT_BASE_PATH);

  const inputRef = useRef<HTMLInputElement>(null);
  const { branches } = useBranchOptions(true);

  const [status, setStatus] = useState("");
  const [branchId, setBranchId] = useState("");
  const [location, setLocation] = useState("");
  const [publicNote, setPublicNote] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [batchMode, setBatchMode] = useState(false);

  const [code, setCode] = useState("");
  const [queue, setQueue] = useState<string[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [busy, setBusy] = useState(false);

  const succeeded = log.filter((item) => item.success).length;
  const failed = log.length - succeeded;

  const refocus = () => setTimeout(() => inputRef.current?.focus(), 0);

  // no answer from the server (no internet): keep the scan and send it later
  const userId = useSelector(
    (state: RootState) =>
      (state.auth?.user as { id?: string } | null)?.id ?? null,
  );
  const isOffline = (error: any) => !error?.response;

  const queueOffline = async (url: string, body: unknown, label: string) => {
    await addToOutbox({ url, method: "POST", body, auth: true, userId, label });
  };

  const statusPayload = () => ({
    status,
    branchId: branchId || undefined,
    location: location.trim() || undefined,
    publicNote: publicNote.trim() || undefined,
    isPublic,
  });

  const addLog = (entry: Omit<LogEntry, "id" | "time">) =>
    setLog((prev) =>
      [{ id: ++logCounter, time: nowText(), ...entry }, ...prev].slice(0, 200),
    );

  // ---------- instant scan ----------

  const scanOne = async (value: string) => {
    setBusy(true);

    try {
      const res = await api.post("/api/v1/shipment-events/scan", {
        code: value,
        ...statusPayload(),
      });
      const data = res?.data?.data;

      addLog({
        code: value,
        success: true,
        trackingNumber: data?.shipment?.trackingNumber,
        status: data?.shipment?.status,
        message: data?.matchedPackageNumber
          ? t(
              `Package ${data.matchedPackageNumber} scanned`,
              `Colis ${data.matchedPackageNumber} scanné`,
            )
          : t("Status updated", "Statut mis à jour"),
      });
    } catch (error: any) {
      if (isOffline(error)) {
        await queueOffline(
          "/api/v1/shipment-events/scan",
          { code: value, ...statusPayload() },
          `Scan ${value}`,
        );
        addLog({
          code: value,
          success: true,
          message: t(
            "Saved offline: it will be sent automatically",
            "Enregistré hors ligne : envoi automatique au retour de la connexion",
          ),
        });
        return;
      }

      addLog({
        code: value,
        success: false,
        message: errorMessage(error, t("Scan failed", "Échec du scan")),
      });
    } finally {
      setBusy(false);
      refocus();
    }
  };

  // ---------- batch: collect, then apply once ----------

  const applyBatch = async () => {
    if (queue.length === 0) return;

    if (!status) {
      toast.error(t("Select a status first", "Sélectionnez d'abord un statut"));
      return;
    }

    setBusy(true);

    try {
      const res = await api.post("/api/v1/shipment-events/scan/bulk", {
        codes: queue,
        ...statusPayload(),
      });

      const data = res?.data?.data;

      for (const item of data?.results ?? []) {
        addLog({
          code: item.code,
          success: item.success,
          trackingNumber: item.trackingNumber,
          status: item.status,
          message: item.success
            ? t("Status updated", "Statut mis à jour")
            : item.message || t("Failed", "Échouées"),
        });
      }

      toast.success(
        t(
          `${data?.summary?.succeeded ?? 0} updated, ${data?.summary?.failed ?? 0} failed`,
          `${data?.summary?.succeeded ?? 0} mis à jour, ${data?.summary?.failed ?? 0} en échec`,
        ),
      );
      setQueue([]);
    } catch (error: any) {
      if (isOffline(error)) {
        await queueOffline(
          "/api/v1/shipment-events/scan/bulk",
          { codes: queue, ...statusPayload() },
          `Scan × ${queue.length}`,
        );
        toast.success(
          t(
            `${queue.length} scan(s) saved offline. They will be sent automatically.`,
            `${queue.length} scan(s) enregistré(s) hors ligne. Envoi automatique au retour de la connexion.`,
          ),
        );
        setQueue([]);
        return;
      }

      toast.error(
        errorMessage(error, t("Bulk scan failed", "Échec du scan groupé")),
      );
    } finally {
      setBusy(false);
      refocus();
    }
  };

  // ---------- input ----------

  const handleEnter = () => {
    const value = code.trim().toUpperCase();

    if (!value) return;

    if (!status) {
      toast.error(t("Select a status first", "Sélectionnez d'abord un statut"));
      return;
    }

    setCode("");

    if (batchMode) {
      setQueue((prev) => (prev.includes(value) ? prev : [...prev, value]));
      refocus();
    } else {
      void scanOne(value);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader
          eyebrow={t("Cargo", "Fret")}
          title={t("Scan Screen", "Écran de scan")}
          subtitle={t(
            "Scan a tracking number or package barcode to update the shipment status. Use the batch mode to collect many codes first.",
            "Scannez un numéro de suivi ou le code-barres d'un colis pour mettre à jour le statut de l'expédition. Utilisez le mode par lot pour collecter d'abord plusieurs codes.",
          )}
          actions={
            <Link href={trackingEventBasePath} className={secondaryButton}>
              <ArrowLeft size={16} />
              {t("Event log", "Journal des événements")}
            </Link>
          }
        />

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Settings */}
          <div className={`${cardClass} space-y-4 lg:col-span-1`}>
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
              {t("Status to apply", "Statut à appliquer")}
            </h2>

            <Field label={t("Status *", "Statut *")}>
              <select
                className={inputClass}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">
                  {t("Select status", "Sélectionner un statut")}
                </option>
                {UPDATABLE_STATUS_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label={t("Branch / Hub", "Agence / Centre")}
              hint={t(
                "Empty keeps each shipment's current branch.",
                "Vide = conserver l'agence actuelle de chaque expédition.",
              )}
            >
              <select
                className={inputClass}
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
              >
                <option value="">
                  {t("Keep current", "Conserver l'actuelle")}
                </option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} ({branch.code})
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t("Location", "Emplacement")}>
              <input
                className={inputClass}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </Field>

            <Field label={t("Public Note", "Note publique")}>
              <input
                className={inputClass}
                value={publicNote}
                onChange={(e) => setPublicNote(e.target.value)}
              />
            </Field>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              {t(
                "Show on the public tracking page",
                "Afficher sur la page de suivi publique",
              )}
            </label>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300"
                checked={batchMode}
                onChange={(e) => {
                  setBatchMode(e.target.checked);
                  refocus();
                }}
              />
              {t(
                "Batch mode (collect codes, then apply)",
                "Mode par lot (collecter les codes, puis appliquer)",
              )}
            </label>
          </div>

          {/* Scanner + results */}
          <div className="space-y-6 lg:col-span-2">
            <div className={cardClass}>
              <label className="block text-sm font-medium text-slate-700">
                {batchMode
                  ? t(
                      "Scan or type a code and press Enter to add it",
                      "Scannez ou saisissez un code et appuyez sur Entrée pour l'ajouter",
                    )
                  : t(
                      "Scan or type a code and press Enter",
                      "Scannez ou saisissez un code et appuyez sur Entrée",
                    )}
                <input
                  ref={inputRef}
                  autoFocus
                  className="mt-2 w-full rounded-2xl border-2 border-blue-200 bg-white px-4 py-4 text-lg font-semibold tracking-wide text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  placeholder="AIL-000001K7Q or AIL-000001K7Q-01"
                  value={code}
                  disabled={busy}
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleEnter();
                    }
                  }}
                />
              </label>

              <p className="mt-2 text-xs text-slate-500">
                {status ? (
                  <>
                    {t("Applying", "Application")}{" "}
                    <strong>{status.replaceAll("_", " ")}</strong>
                  </>
                ) : (
                  t(
                    "Select the status on the left before scanning.",
                    "Sélectionnez le statut à gauche avant de scanner.",
                  )
                )}
                {" · "}
                {succeeded} {t("done ·", "réussis ·")} {failed}{" "}
                {t("failed", "en échec")}
              </p>
            </div>

            {batchMode && (
              <div className={cardClass}>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                    {t("Batch (", "Lot (")}
                    {queue.length})
                  </h2>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={secondaryButton}
                      disabled={busy || queue.length === 0}
                      onClick={() => setQueue([])}
                    >
                      {t("Clear", "Effacer")}
                    </button>
                    <button
                      type="button"
                      className={buttonClass}
                      disabled={busy || queue.length === 0 || !status}
                      onClick={() => void applyBatch()}
                    >
                      {busy
                        ? t("Applying...", "Application...")
                        : t(
                            `Apply to ${queue.length}`,
                            `Appliquer à ${queue.length}`,
                          )}
                    </button>
                  </div>
                </div>

                {queue.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    {t("No codes yet.", "Aucun code pour le moment.")}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {queue.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                      >
                        {item}
                        <button
                          type="button"
                          className="text-slate-400 hover:text-red-600"
                          onClick={() =>
                            setQueue((prev) => prev.filter((c) => c !== item))
                          }
                          aria-label={t(`Remove ${item}`, `Retirer ${item}`)}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className={cardClass}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                  {t("Results", "Résultats")}
                </h2>
                {log.length > 0 && (
                  <button
                    type="button"
                    className="text-sm font-medium text-blue-600 hover:underline"
                    onClick={() => setLog([])}
                  >
                    {t("Clear", "Effacer")}
                  </button>
                )}
              </div>

              {log.length === 0 ? (
                <p className="text-sm text-slate-500">
                  {t("Nothing scanned yet.", "Rien n'a encore été scanné.")}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {log.map((entry) => (
                    <li key={entry.id} className="flex items-start gap-3 py-3">
                      <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                          entry.success ? "bg-emerald-500" : "bg-red-500"
                        }`}
                      />
                      <div className="flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
                          {entry.trackingNumber || entry.code}
                          {entry.status && (
                            <ShipmentStatusBadge value={entry.status} />
                          )}
                        </p>
                        <p
                          className={`text-sm ${entry.success ? "text-slate-500" : "text-red-600"}`}
                        >
                          {entry.message}
                          {entry.trackingNumber &&
                          entry.trackingNumber !== entry.code
                            ? t(
                                ` · scanned ${entry.code}`,
                                ` · scanné ${entry.code}`,
                              )
                            : ""}
                        </p>
                      </div>
                      <span className="text-xs text-slate-400">
                        {entry.time}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
