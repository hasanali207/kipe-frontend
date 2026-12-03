"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  ConfirmDialog,
  Field,
  Meta,
  Modal,
  PageHeader,
  Pagination,
  buttonClass,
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
  ShipmentStatusBadge,
  weightText,
} from "@/components/shipment/shipment.shared";
import useBranchOptions from "@/components/warehouse-location/useBranchOptions";
import { Boxes, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  PACKAGE_BASE_PATH,
  PACKAGE_STATUS_OPTIONS,
  PackageItem,
  PackageStatusBadge,
  canEditPackages,
  canMovePackages,
  sizeText,
} from "./package.shared";
import { useLang } from "../Homepages/LanguageProvider";
import PackageForm from "./PackageForm";

type LocationOption = {
  id: string;
  code: string;
  description?: string | null;
  branch?: { name: string };
};

export default function PackageList() {
  const { t } = useLang();
  const [formKey, setFormKey] = useState(0);
  const packageBasePath = useDashboardPath(PACKAGE_BASE_PATH);
  const shipmentBasePath = useDashboardPath(SHIPMENT_BASE_PATH);

  const searchParams = useSearchParams();
  const [shipmentFilter, setShipmentFilter] = useState(searchParams.get("shipmentId") ?? "");

  // List (paginated)
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [statusFilter, setStatusFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const { branches } = useBranchOptions();

  // Row actions
  const [processingId, setProcessingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<PackageItem | null>(null);

  const [moveTarget, setMoveTarget] = useState<PackageItem | null>(null);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [moveLocationId, setMoveLocationId] = useState("");

  const [reportTarget, setReportTarget] = useState<PackageItem | null>(null);
  const [reportType, setReportType] = useState("");
  const [reportNote, setReportNote] = useState("");

  // ==========================================================
  // LOADER
  // ==========================================================

  const loadPackages = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/packages", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          status: statusFilter || undefined,
          branchId: branchFilter || undefined,
          shipmentId: shipmentFilter || undefined,
        },
      });

      const nextMeta = unwrapMeta(res, page, limit);
      const list = unwrapList(res);

      // current page became empty -> go to the last page
      if (list.length === 0 && page > 1 && nextMeta.total > 0) {
        setPage(Math.max(1, Math.ceil(nextMeta.total / limit)));
        return;
      }

      setPackages(list);
      setMeta(nextMeta);
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to load packages", "Échec du chargement des colis")),
      );
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, branchFilter, shipmentFilter, t]);

  useEffect(() => {
    void loadPackages();
  }, [loadPackages]);

  // locations of the branch that holds the package's shipment
  useEffect(() => {
    if (!moveTarget) return;

    let cancelled = false;
    setLocations([]);
    setMoveLocationId(moveTarget.locationId ?? "");

    api
      .get("/api/v1/warehouse-locations", {
        params: {
          page: 1,
          limit: 100,
          isActive: "true",
          sortBy: "code",
          sortOrder: "asc",
          branchId: moveTarget.shipment?.currentBranchId || undefined,
        },
      })
      .then((res) => {
        if (!cancelled) setLocations(unwrapList(res));
      })
      .catch(() => {
        if (!cancelled)
          toast.error(t("Failed to load locations", "Échec du chargement des emplacements"));
      });

    return () => {
      cancelled = true;
    };
  }, [moveTarget, t]);

  // ==========================================================
  // ACTIONS
  // ==========================================================

  const submitMove = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!moveTarget) return;

    setProcessingId(moveTarget.id);

    try {
      await api.patch(`/api/v1/packages/${moveTarget.id}/location`, {
        locationId: moveLocationId || null,
      });
      toast.success(t("Package location updated", "Emplacement du colis mis à jour"));
      setMoveTarget(null);
      await loadPackages();
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to move package", "Échec du déplacement du colis")),
      );
    } finally {
      setProcessingId("");
    }
  };

  const submitReport = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!reportTarget) return;

    if (!reportType) {
      toast.error(t("Select a status", "Sélectionnez un statut"));
      return;
    }

    setProcessingId(reportTarget.id);

    try {
      await api.post(`/api/v1/packages/${reportTarget.id}/exceptions`, {
        type: reportType,
        description: reportNote.trim() || undefined,
      });
      toast.success(t("Package status recorded", "Statut du colis enregistré"));
      setReportTarget(null);
      await loadPackages();
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to record package status", "Échec de l'enregistrement du statut du colis"),
        ),
      );
    } finally {
      setProcessingId("");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setProcessingId(deleteTarget.id);

    try {
      await api.delete(`/api/v1/packages/${deleteTarget.id}`);
      toast.success(t("Package deleted", "Colis supprimé"));
      setDeleteTarget(null);
      await loadPackages();
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to delete package", "Échec de la suppression du colis")),
      );
      setDeleteTarget(null);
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
          icon={<Boxes size={15} />}
          stat={{ label: t("Total", "Total"), value: meta.total.toLocaleString() }}
          eyebrow={t("Cargo", "Fret")}
          title={t("Packages", "Colis")}
          subtitle={t(
            "Every package has its own barcode. Store packages in warehouse locations and report damaged, missing or repacked ones.",
            "Chaque colis possède son propre code-barres. Rangez les colis dans les emplacements d'entrepôt et signalez ceux qui sont endommagés, manquants ou reconditionnés.",
          )}
          actions={
            <>
              <button
                type="button"
                onClick={() => void loadPackages()}
                disabled={loading}
                className={secondaryButton}
              >
                <RefreshCw size={16} />
                {loading ? t("Refreshing...", "Actualisation...") : t("Refresh", "Actualiser")}
              </button>
            </>
          }
        />

        {/* Create form on top, list below */}
        <PackageForm
          key={formKey}
          mode="create"
          embedded
          onSuccess={() => {
            setFormKey((prev) => prev + 1);
            void loadPackages();
          }}
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                {t("All Packages", "Tous les colis")}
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
                  "Search barcode, tracking number, contents...",
                  "Rechercher code-barres, numéro de suivi, contenu...",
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
                <option value="">{t("All package statuses", "Tous les statuts de colis")}</option>
                {PACKAGE_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={branchFilter}
                onChange={(e) => {
                  setBranchFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">
                  {t("Stored in any branch", "Stocké dans n'importe quelle agence")}
                </option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} ({branch.code})
                  </option>
                ))}
              </select>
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
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Barcode", "Code-barres")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Shipment", "Expédition")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Type / Qty", "Type / Qté")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Weight / Size", "Poids / Dimensions")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Contents", "Contenu")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Location", "Emplacement")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Status", "Statut")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Actions", "Actions")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {packages.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-slate-50">
                    <td className="px-4 py-4 font-semibold text-blue-700">{pkg.packageNumber}</td>
                    <td className="px-4 py-4">
                      {pkg.shipment ? (
                        <>
                          <Link
                            href={`${shipmentBasePath}/${pkg.shipment.id}`}
                            className="font-medium text-slate-800 hover:underline"
                          >
                            {pkg.shipment.trackingNumber}
                          </Link>
                          <p className="mt-1">
                            <ShipmentStatusBadge value={pkg.shipment.status} />
                          </p>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      {pkg.packageType || "—"} · {pkg.quantity}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-slate-800">{weightText(pkg.weight)}</p>
                      <p className="text-xs text-slate-500">{sizeText(pkg)}</p>
                    </td>
                    <td className="max-w-[200px] px-4 py-4 text-slate-600">
                      {pkg.contentsDescription || "—"}
                    </td>
                    <td className="px-4 py-4">
                      {pkg.location ? (
                        <>
                          <p className="font-medium text-slate-800">{pkg.location.code}</p>
                          <p className="text-xs text-slate-500">{pkg.location.branch?.name}</p>
                        </>
                      ) : (
                        <span className="text-slate-400">{t("Not stored", "Non stocké")}</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <PackageStatusBadge value={pkg.status} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {canEditPackages(pkg.shipment) && (
                          <Link
                            href={`${packageBasePath}/${pkg.id}/edit`}
                            className={`${smallButton} bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 hover:bg-blue-600 hover:text-white hover:ring-blue-600`}
                          >
                            {t("Edit", "Modifier")}
                          </Link>
                        )}

                        {canMovePackages(pkg.shipment) && (
                          <button
                            type="button"
                            onClick={() => setMoveTarget(pkg)}
                            className={`${smallButton} bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-blue-50 hover:text-blue-700 hover:ring-blue-200`}
                          >
                            {t("Move", "Déplacer")}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setReportTarget(pkg);
                            setReportType("");
                            setReportNote("");
                          }}
                          className={`${smallButton} bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100 hover:bg-amber-500 hover:text-white hover:ring-amber-500`}
                        >
                          {t("Report", "Signaler")}
                        </button>

                        {canEditPackages(pkg.shipment) && (
                          <button
                            type="button"
                            disabled={processingId === pkg.id}
                            onClick={() => setDeleteTarget(pkg)}
                            className={`${smallButton} bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100 hover:bg-rose-600 hover:text-white hover:ring-rose-600`}
                          >
                            {t("Delete", "Supprimer")}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && packages.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      {t("No packages found.", "Aucun colis trouvé.")}
                    </td>
                  </tr>
                )}

                {loading && packages.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      {t("Loading packages...", "Chargement des colis...")}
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

      {/* Move to location */}
      {moveTarget && (
        <Modal
          title={t(`Move ${moveTarget.packageNumber}`, `Déplacer ${moveTarget.packageNumber}`)}
          onClose={() => setMoveTarget(null)}
        >
          <form onSubmit={submitMove} className="space-y-4">
            <p className="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">
              {t(
                "Only active locations of the branch that holds the shipment are listed.",
                "Seuls les emplacements actifs de l'agence qui détient l'expédition sont listés.",
              )}
            </p>

            <Field label={t("Warehouse Location", "Emplacement d'entrepôt")}>
              <select
                className={inputClass}
                value={moveLocationId}
                onChange={(e) => setMoveLocationId(e.target.value)}
              >
                <option value="">
                  {t("Not stored (remove from location)", "Non stocké (retirer de l'emplacement)")}
                </option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.code}
                    {location.description
                      ? t(` - ${location.description}`, ` - ${location.description}`)
                      : ""}
                  </option>
                ))}
              </select>
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className={secondaryButton} onClick={() => setMoveTarget(null)}>
                {t("Back", "Retour")}
              </button>
              <button
                type="submit"
                className={buttonClass}
                disabled={processingId === moveTarget.id}
              >
                {processingId === moveTarget.id
                  ? t("Saving...", "Enregistrement...")
                  : t("Save Location", "Enregistrer l'emplacement")}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Report exception */}
      {reportTarget && (
        <Modal
          title={t(
            `Report ${reportTarget.packageNumber}`,
            `Signaler ${reportTarget.packageNumber}`,
          )}
          onClose={() => setReportTarget(null)}
        >
          <form onSubmit={submitReport} className="space-y-4">
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              {t("Current status:", "Statut actuel :")} <strong>{reportTarget.status}</strong>
              {t(
                ". Choose NORMAL to mark a problem as resolved. A staff-only note is added to the shipment history.",
                ". Choisissez NORMAL pour marquer un problème comme résolu. Une note réservée au personnel est ajoutée à l'historique de l'expédition.",
              )}
            </p>

            <Field label={t("New Status *", "Nouveau statut *")}>
              <select
                className={inputClass}
                required
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
              >
                <option value="">{t("Select status", "Sélectionner un statut")}</option>
                {PACKAGE_STATUS_OPTIONS.filter((s) => s !== reportTarget.status).map((status) => (
                  <option key={status} value={status}>
                    {status === "NORMAL" ? t("NORMAL (resolved)", "NORMAL (résolu)") : status}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t("Description", "Description")}>
              <textarea
                className={inputClass}
                rows={3}
                value={reportNote}
                placeholder={t("What happened?", "Que s'est-il passé ?")}
                onChange={(e) => setReportNote(e.target.value)}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setReportTarget(null)}
              >
                {t("Back", "Retour")}
              </button>
              <button
                type="submit"
                className={buttonClass}
                disabled={processingId === reportTarget.id}
              >
                {processingId === reportTarget.id
                  ? t("Saving...", "Enregistrement...")
                  : t("Save", "Enregistrer")}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={t(
            `Delete ${deleteTarget.packageNumber}`,
            `Supprimer ${deleteTarget.packageNumber}`,
          )}
          message={t(
            "Delete this package? This cannot be undone. The shipment's package count and weight are recalculated.",
            "Supprimer ce colis ? Cette action est irréversible. Le nombre de colis et le poids de l'expédition sont recalculés.",
          )}
          loading={processingId === deleteTarget.id}
          onConfirm={() => void confirmDelete()}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
