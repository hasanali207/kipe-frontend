"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  useConfirm,
  Meta,
  PageHeader,
  Pagination,
  cardClass,
  emptyMeta,
  errorMessage,
  inputClass,
  secondaryButton,
  smallButton,
  unwrapList,
  unwrapMeta,
  useDebounce,
} from "@/components/shared/crud-ui";
import {
  SHIPMENT_BASE_PATH,
  SHIPMENT_STATUS_OPTIONS,
  ShipmentStatusBadge,
  formatDateTime,
} from "@/components/shipment/shipment.shared";
import useBranchOptions from "@/components/warehouse-location/useBranchOptions";
import { MapPin, RefreshCw, ScanLine } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  SCAN_PATH,
  TRACKING_EVENT_BASE_PATH,
  TrackingEvent,
  VisibilityBadge,
} from "./tracking-event.shared";
import { useLang } from "../Homepages/LanguageProvider";
import TrackingEventForm from "./TrackingEventForm";

export default function TrackingEventList() {
  const { t } = useLang();
  const scanPath = useDashboardPath(SCAN_PATH);
  const [formKey, setFormKey] = useState(0);
  const trackingEventBasePath = useDashboardPath(TRACKING_EVENT_BASE_PATH);
  const shipmentBasePath = useDashboardPath(SHIPMENT_BASE_PATH);
  const { confirm, confirmDialog } = useConfirm();

  const searchParams = useSearchParams();
  const [shipmentFilter, setShipmentFilter] = useState(searchParams.get("shipmentId") ?? "");

  // List (paginated)
  const [events, setEvents] = useState<TrackingEvent[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [statusFilter, setStatusFilter] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const { branches } = useBranchOptions();

  const [processingId, setProcessingId] = useState("");

  // ==========================================================
  // LOADER
  // ==========================================================

  const loadEvents = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/shipment-events", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          status: statusFilter || undefined,
          isPublic: visibilityFilter || undefined,
          branchId: branchFilter || undefined,
          shipmentId: shipmentFilter || undefined,
          from: fromDate || undefined,
          to: toDate || undefined,
        },
      });

      const nextMeta = unwrapMeta(res, page, limit);
      const list = unwrapList(res);

      // current page became empty -> go to the last page
      if (list.length === 0 && page > 1 && nextMeta.total > 0) {
        setPage(Math.max(1, Math.ceil(nextMeta.total / limit)));
        return;
      }

      setEvents(list);
      setMeta(nextMeta);
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to load tracking events", "Échec du chargement des événements de suivi"),
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [
    page,
    limit,
    debouncedSearch,
    statusFilter,
    visibilityFilter,
    branchFilter,
    shipmentFilter,
    fromDate,
    toDate,
    t,
  ]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  // ==========================================================
  // ACTIONS
  // ==========================================================

  const toggleVisibility = async (event: TrackingEvent) => {
    const next = !event.isPublic;

    if (
      !(await confirm(
        next
          ? t(
              "Show this event on the public tracking page?",
              "Afficher cet événement sur la page de suivi publique ?",
            )
          : t(
              "Hide this event from the public tracking page?",
              "Masquer cet événement de la page de suivi publique ?",
            ),
      ))
    ) {
      return;
    }

    setProcessingId(event.id);

    try {
      await api.patch(`/api/v1/shipment-events/${event.id}`, { isPublic: next });
      toast.success(
        next
          ? t("Event is now public", "L'événement est maintenant public")
          : t("Event is now staff only", "L'événement est maintenant réservé au personnel"),
      );
      await loadEvents();
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to update event", "Échec de la mise à jour de l'événement")),
      );
    } finally {
      setProcessingId("");
    }
  };

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          icon={<MapPin size={15} />}
          stat={{ label: t("Total", "Total"), value: meta.total.toLocaleString() }}
          eyebrow={t("Cargo", "Fret")}
          title={t("Tracking Events", "Événements de suivi")}
          subtitle={t(
            "Every status change and note of every shipment. History is permanent: hide an event from the public page instead of deleting it.",
            "Chaque changement de statut et chaque note de toutes les expéditions. L'historique est permanent : masquez un événement de la page publique au lieu de le supprimer.",
          )}
          actions={
            <>
              <button
                type="button"
                onClick={() => void loadEvents()}
                disabled={loading}
                className={secondaryButton}
              >
                <RefreshCw size={16} />
                {loading ? t("Refreshing...", "Actualisation...") : t("Refresh", "Actualiser")}
              </button>

              <Link href={scanPath} className={secondaryButton}>
                <ScanLine size={16} />
                {t("Scan Screen", "Écran de scan")}
              </Link>
            </>
          }
        />

        {/* Create form on top, list below */}
        <TrackingEventForm
          key={formKey}
          mode="create"
          embedded
          onSuccess={() => {
            setFormKey((prev) => prev + 1);
            void loadEvents();
          }}
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                {t("Event Log", "Journal des événements")}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {meta.total.toLocaleString()} {t("records", "enregistrements")}
                {shipmentFilter && (
                  <>
                    {" "}
                    {t("· one shipment only ·", "· une seule expédition ·")}{" "}
                    <button
                      type="button"
                      className="font-medium text-blue-600 hover:underline"
                      onClick={() => {
                        setShipmentFilter("");
                        setPage(1);
                      }}
                    >
                      {t("Show all", "Tout afficher")}
                    </button>
                  </>
                )}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input
                className={`${inputClass} mt-0`}
                placeholder={t(
                  "Search tracking number, location, notes...",
                  "Rechercher numéro de suivi, lieu, notes...",
                )}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />

              <select
                className={`${inputClass} mt-0`}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t("All statuses", "Tous les statuts")}</option>
                {SHIPMENT_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={visibilityFilter}
                onChange={(e) => {
                  setVisibilityFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t("Public and staff only", "Public et personnel")}</option>
                <option value="true">{t("Public only", "Public uniquement")}</option>
                <option value="false">{t("Staff only", "Personnel uniquement")}</option>
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={branchFilter}
                onChange={(e) => {
                  setBranchFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t("All branches", "Toutes les agences")}</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} ({branch.code})
                  </option>
                ))}
              </select>

              <input
                className={`${inputClass} mt-0`}
                type="date"
                value={fromDate}
                title={t("From", "De")}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
              />

              <input
                className={`${inputClass} mt-0`}
                type="date"
                value={toDate}
                title={t("To", "À")}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div
            className={`overflow-x-auto rounded-xl border border-slate-200 transition-opacity ${
              loading ? "opacity-50" : ""
            }`}
          >
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Time", "Heure")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Shipment", "Expédition")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Event", "Événement")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Where", "Lieu")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Notes", "Notes")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Visibility", "Visibilité")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("By", "Par")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Actions", "Actions")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {formatDateTime(event.eventTime)}
                    </td>
                    <td className="px-4 py-4">
                      {event.shipment ? (
                        <>
                          <Link
                            href={`${shipmentBasePath}/${event.shipment.id}`}
                            className="font-semibold text-blue-700 hover:underline"
                          >
                            {event.shipment.trackingNumber}
                          </Link>
                          <p className="mt-1">
                            <ShipmentStatusBadge value={event.shipment.status} />
                          </p>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <ShipmentStatusBadge value={event.status} />
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      {[event.branch?.name, event.location].filter(Boolean).join(" · ") || "—"}
                    </td>
                    <td className="max-w-[260px] px-4 py-4">
                      {event.publicNote && (
                        <p className="text-slate-700">
                          {t("Public:", "Public :")} {event.publicNote}
                        </p>
                      )}
                      {event.notes && (
                        <p className="text-xs text-slate-500">
                          {t("Internal:", "Interne :")} {event.notes}
                        </p>
                      )}
                      {!event.publicNote && !event.notes && "—"}
                    </td>
                    <td className="px-4 py-4">
                      <VisibilityBadge isPublic={event.isPublic} />
                    </td>
                    <td className="px-4 py-4 text-slate-600">{event.createdBy?.name || "—"}</td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link
                          href={`${trackingEventBasePath}/${event.id}/edit`}
                          className={`${smallButton} bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 hover:bg-blue-600 hover:text-white hover:ring-blue-600`}
                        >
                          {t("Edit", "Modifier")}
                        </Link>

                        <button
                          type="button"
                          disabled={processingId === event.id}
                          onClick={() => void toggleVisibility(event)}
                          className={`${smallButton} ${
                            event.isPublic
                              ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100 hover:bg-amber-500 hover:text-white hover:ring-amber-500"
                              : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100 hover:bg-emerald-500 hover:text-white hover:ring-emerald-500"
                          }`}
                        >
                          {event.isPublic ? t("Hide", "Masquer") : t("Show", "Afficher")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && events.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      {t("No tracking events found.", "Aucun événement de suivi trouvé.")}
                    </td>
                  </tr>
                )}

                {loading && events.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      {t("Loading tracking events...", "Chargement des événements de suivi...")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            meta={meta}
            disabled={loading}
            onPageChange={setPage}
            onLimitChange={(value) => {
              setLimit(value);
              setPage(1);
            }}
          />
        </div>
      </div>
      {confirmDialog}
    </div>
  );
}
