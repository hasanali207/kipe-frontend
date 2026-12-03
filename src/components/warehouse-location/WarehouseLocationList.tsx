"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  useConfirm,
  ActiveBadge,
  ConfirmDialog,
  Meta,
  PageHeader,
  Pagination,
  cardClass,
  emptyMeta,
  errorMessage,
  formatDate,
  inputClass,
  secondaryButton,
  smallButton,
  unwrapList,
  unwrapMeta,
  useDebounce,
} from "@/components/shared/crud-ui";
import { RefreshCw, Warehouse } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import useBranchOptions from "./useBranchOptions";
import { WAREHOUSE_LOCATION_BASE_PATH, WarehouseLocation } from "./warehouse-location.shared";
import { useLang } from "../Homepages/LanguageProvider";
import WarehouseLocationForm from "./WarehouseLocationForm";

export default function WarehouseLocationList() {
  const { t } = useLang();
  const [formKey, setFormKey] = useState(0);
  const warehouseLocationBasePath = useDashboardPath(WAREHOUSE_LOCATION_BASE_PATH);
  const { confirm, confirmDialog } = useConfirm();

  // List (paginated)
  const [locations, setLocations] = useState<WarehouseLocation[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [branchFilter, setBranchFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const { branches } = useBranchOptions();

  // Row actions
  const [processingId, setProcessingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<WarehouseLocation | null>(null);

  // ==========================================================
  // LOADER
  // ==========================================================

  const loadLocations = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/warehouse-locations", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          branchId: branchFilter || undefined,
          isActive: statusFilter || undefined,
        },
      });

      const nextMeta = unwrapMeta(res, page, limit);
      const list = unwrapList(res);

      // current page became empty -> go to the last page
      if (list.length === 0 && page > 1 && nextMeta.total > 0) {
        setPage(Math.max(1, Math.ceil(nextMeta.total / limit)));
        return;
      }

      setLocations(list);
      setMeta(nextMeta);
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to load locations", "Échec du chargement des emplacements")),
      );
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, branchFilter, statusFilter, t]);

  useEffect(() => {
    void loadLocations();
  }, [loadLocations]);

  // ==========================================================
  // ACTIONS
  // ==========================================================

  const toggleActive = async (location: WarehouseLocation) => {
    const next = !location.isActive;

    if (
      !(await confirm(
        t(
          `${next ? "Activate" : "Deactivate"} ${location.code}?`,
          `${next ? "Activer" : "Désactiver"} ${location.code} ?`,
        ),
      ))
    ) {
      return;
    }

    setProcessingId(location.id);

    try {
      await api.patch(`/api/v1/warehouse-locations/${location.id}`, {
        isActive: next,
      });
      toast.success(
        next
          ? t("Location activated", "Emplacement activé")
          : t("Location deactivated", "Emplacement désactivé"),
      );
      await loadLocations();
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to update location", "Échec de la mise à jour de l'emplacement"),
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
      await api.delete(`/api/v1/warehouse-locations/${deleteTarget.id}`);
      toast.success(t("Location deleted", "Emplacement supprimé"));
      setDeleteTarget(null);
      await loadLocations();
    } catch (error: any) {
      // 409: packages are stored here -> backend message explains
      toast.error(
        errorMessage(
          error,
          t("Failed to delete location", "Échec de la suppression de l'emplacement"),
        ),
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
          icon={<Warehouse size={15} />}
          stat={{ label: t("Total", "Total"), value: meta.total.toLocaleString() }}
          eyebrow={t("Warehouse", "Entrepôt")}
          title={t("Warehouse Locations", "Emplacements d'entrepôt")}
          subtitle={t(
            "Bins and shelves used to store packages inside a branch or warehouse.",
            "Casiers et étagères servant à stocker les colis dans une agence ou un entrepôt.",
          )}
          actions={
            <>
              <button
                type="button"
                onClick={() => void loadLocations()}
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
        <WarehouseLocationForm
          key={formKey}
          mode="create"
          embedded
          onSuccess={() => {
            setFormKey((prev) => prev + 1);
            void loadLocations();
          }}
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                {t("All Locations", "Tous les emplacements")}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {meta.total.toLocaleString()} {t("records", "enregistrements")}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input
                className={`${inputClass} mt-0`}
                placeholder={t(
                  "Search code, description, branch...",
                  "Rechercher code, description, agence...",
                )}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />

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

              <select
                className={`${inputClass} mt-0`}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t("All statuses", "Tous les statuts")}</option>
                <option value="true">{t("Active", "Actif")}</option>
                <option value="false">{t("Inactive", "Inactif")}</option>
              </select>
            </div>
          </div>

          <div
            className={`overflow-x-auto rounded-xl border border-slate-200 transition-opacity ${
              loading ? "opacity-50" : ""
            }`}
          >
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Code", "Code")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Description", "Description")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Branch", "Agence")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Packages", "Colis")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Created", "Créé le")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Status", "Statut")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Actions", "Actions")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {locations.map((location) => (
                  <tr key={location.id} className="hover:bg-slate-50">
                    <td className="px-4 py-4 font-semibold text-blue-700">{location.code}</td>
                    <td className="max-w-[260px] px-4 py-4 text-slate-700">
                      {location.description || "—"}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-slate-800">{location.branch?.name || "—"}</p>
                      <p className="text-xs text-slate-500">{location.branch?.code || ""}</p>
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      {(location._count?.packages ?? 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-4 text-slate-600">{formatDate(location.createdAt)}</td>
                    <td className="px-4 py-4">
                      <ActiveBadge active={location.isActive} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link
                          href={`${warehouseLocationBasePath}/${location.id}/edit`}
                          className={`${smallButton} bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 hover:bg-blue-600 hover:text-white hover:ring-blue-600`}
                        >
                          {t("Edit", "Modifier")}
                        </Link>

                        <button
                          type="button"
                          disabled={processingId === location.id}
                          onClick={() => void toggleActive(location)}
                          className={`${smallButton} ${
                            location.isActive
                              ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100 hover:bg-amber-500 hover:text-white hover:ring-amber-500"
                              : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100 hover:bg-emerald-500 hover:text-white hover:ring-emerald-500"
                          }`}
                        >
                          {location.isActive
                            ? t("Deactivate", "Désactiver")
                            : t("Activate", "Activer")}
                        </button>

                        <button
                          type="button"
                          disabled={processingId === location.id}
                          onClick={() => setDeleteTarget(location)}
                          className={`${smallButton} bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100 hover:bg-rose-600 hover:text-white hover:ring-rose-600`}
                        >
                          {t("Delete", "Supprimer")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && locations.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      {t("No locations found.", "Aucun emplacement trouvé.")}
                    </td>
                  </tr>
                )}

                {loading && locations.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      {t("Loading locations...", "Chargement des emplacements...")}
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

      {deleteTarget && (
        <ConfirmDialog
          title={t(`Delete ${deleteTarget.code}`, `Supprimer ${deleteTarget.code}`)}
          message={t(
            `Delete location "${deleteTarget.code}"? This cannot be undone. A location that still holds packages cannot be deleted - move the packages or deactivate it instead.`,
            `Supprimer l'emplacement "${deleteTarget.code}" ? Cette action est irréversible. Un emplacement qui contient encore des colis ne peut pas être supprimé - déplacez les colis ou désactivez-le.`,
          )}
          loading={processingId === deleteTarget.id}
          onConfirm={() => void confirmDelete()}
          onClose={() => setDeleteTarget(null)}
        />
      )}
      {confirmDialog}
    </div>
  );
}
