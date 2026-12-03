"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  useConfirm,
  ActiveBadge,
  PageHeader,
  cardClass,
  errorMessage,
  inputClass,
  secondaryButton,
  smallButton,
  unwrapList,
  useDebounce,
  usePaged,
  Pagination,
} from "@/components/shared/crud-ui";
import { ListChecks, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ColorDot, STATUS_SETTING_BASE_PATH, StatusSetting, YesNo } from "./status-setting.shared";
import { useLang } from "../Homepages/LanguageProvider";

export default function StatusSettingList() {
  const { t } = useLang();
  const statusSettingBasePath = useDashboardPath(STATUS_SETTING_BASE_PATH);
  const { confirm, confirmDialog } = useConfirm();

  const [items, setItems] = useState<StatusSetting[]>([]);
  const paged = usePaged(items);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [processingId, setProcessingId] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/status-settings", {
        params: {
          searchTerm: debouncedSearch || undefined,
          isException: typeFilter || undefined,
          isActive: statusFilter || undefined,
        },
      });

      setItems(unwrapList(res));
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to load status settings", "Échec du chargement des paramètres de statut"),
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, typeFilter, statusFilter, t]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const toggleActive = async (item: StatusSetting) => {
    const next = !item.isActive;

    if (
      !(await confirm(
        t(
          `${next ? "Activate" : "Deactivate"} "${item.label}"?`,
          `${next ? "Activer" : "Désactiver"} "${item.label}" ?`,
        ),
      ))
    ) {
      return;
    }

    setProcessingId(item.id);

    try {
      await api.patch(`/api/v1/status-settings/${item.id}`, { isActive: next });
      toast.success(
        next ? t("Status activated", "Statut activé") : t("Status deactivated", "Statut désactivé"),
      );
      await loadItems();
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to update status", "Échec de la mise à jour du statut")),
      );
    } finally {
      setProcessingId("");
    }
  };

  const resetItem = async (item: StatusSetting) => {
    if (
      !(await confirm(
        t(
          `Reset "${item.label}" to its default label, color and order?`,
          `Réinitialiser "${item.label}" à son libellé, sa couleur et son ordre par défaut ?`,
        ),
      ))
    ) {
      return;
    }

    setProcessingId(item.id);

    try {
      await api.patch(`/api/v1/status-settings/${item.id}/reset`);
      toast.success(t("Status reset to default", "Statut réinitialisé par défaut"));
      await loadItems();
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to reset status", "Échec de la réinitialisation du statut")),
      );
    } finally {
      setProcessingId("");
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          stat={{ label: t("Total", "Total"), value: items.length.toLocaleString() }}
          icon={<ListChecks size={15} />}
          eyebrow={t("Settings", "Paramètres")}
          title={t("Shipment Status Flow", "Flux des statuts d'expédition")}
          subtitle={t(
            "Rename statuses, set colors and order, and choose what customers see on the tracking page. Statuses are a fixed set: deactivate the ones you do not use.",
            "Renommez les statuts, définissez les couleurs et l'ordre, et choisissez ce que les clients voient sur la page de suivi. Les statuts forment un ensemble fixe : désactivez ceux que vous n'utilisez pas.",
          )}
          actions={
            <button
              type="button"
              onClick={() => void loadItems()}
              disabled={loading}
              className={secondaryButton}
            >
              <RefreshCw size={16} />
              {loading ? t("Refreshing...", "Actualisation...") : t("Refresh", "Actualiser")}
            </button>
          }
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                {t("All Statuses", "Tous les statuts")}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {items.length.toLocaleString()} {t("statuses", "statuts")}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input
                className={`${inputClass} mt-0`}
                placeholder={t("Search label...", "Rechercher un libellé...")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <select
                className={`${inputClass} mt-0`}
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="">{t("Flow and exceptions", "Flux et exceptions")}</option>
                <option value="false">{t("Normal flow", "Flux normal")}</option>
                <option value="true">{t("Exceptions", "Exceptions")}</option>
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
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
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Order", "Ordre")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Status", "Statut")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Public Label", "Libellé public")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Type", "Type")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Public", "Public")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Notify", "Notifier")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("State", "État")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Actions", "Actions")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {paged.rows.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-4 py-4 text-slate-600">{item.sortOrder}</td>
                    <td className="px-4 py-4">
                      <p className="flex items-center gap-2 font-medium text-slate-800">
                        <ColorDot color={item.color} />
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-400">{item.status}</p>
                    </td>
                    <td className="px-4 py-4 text-slate-700">{item.publicLabel || "—"}</td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          item.isException ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {item.isException ? t("Exception", "Exception") : t("Flow", "Flux")}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <YesNo value={item.isPublicVisible} />
                    </td>
                    <td className="px-4 py-4">
                      <YesNo value={item.notifyCustomer} />
                    </td>
                    <td className="px-4 py-4">
                      <ActiveBadge active={item.isActive} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link
                          href={`${statusSettingBasePath}/${item.id}/edit`}
                          className={`${smallButton} bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 hover:bg-blue-600 hover:text-white hover:ring-blue-600`}
                        >
                          {t("Edit", "Modifier")}
                        </Link>

                        <button
                          type="button"
                          disabled={processingId === item.id}
                          onClick={() => void toggleActive(item)}
                          className={`${smallButton} ${
                            item.isActive
                              ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100 hover:bg-amber-500 hover:text-white hover:ring-amber-500"
                              : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100 hover:bg-emerald-500 hover:text-white hover:ring-emerald-500"
                          }`}
                        >
                          {item.isActive ? t("Deactivate", "Désactiver") : t("Activate", "Activer")}
                        </button>

                        <button
                          type="button"
                          disabled={processingId === item.id}
                          onClick={() => void resetItem(item)}
                          className={`${smallButton} bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-blue-50 hover:text-blue-700 hover:ring-blue-200`}
                        >
                          {t("Reset", "Réinitialiser")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      {t("No statuses found.", "Aucun statut trouvé.")}
                    </td>
                  </tr>
                )}

                {loading && items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      {t("Loading statuses...", "Chargement des statuts...")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            meta={paged.meta}
            disabled={loading}
            onPageChange={paged.setPage}
            onLimitChange={paged.setLimit}
          />
        </div>
      </div>
      {confirmDialog}
    </div>
  );
}
