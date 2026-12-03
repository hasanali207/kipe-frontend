"use client";

import api from "@/lib/axios";
import {
  Meta,
  Modal,
  PageHeader,
  Pagination,
  cardClass,
  dangerButton,
  emptyMeta,
  errorMessage,
  inputClass,
  secondaryButton,
  unwrapList,
  unwrapMeta,
  useDebounce,
  useDashboardLink,
} from "@/components/shared/crud-ui";
import { formatDateTime } from "@/components/shipment/shipment.shared";
import { Download, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ActionBadge, AuditLog, DataDiff, Facet, entityHref } from "./audit-log.shared";
import { useLang } from "../Homepages/LanguageProvider";

type PurgeResult = { dryRun: boolean; retentionDays: number; cutoff: string; count: number };

export default function AuditLogList() {
  const { t } = useLang();
  const dashboardLink = useDashboardLink();

  const searchParams = useSearchParams();
  const [entityIdFilter, setEntityIdFilter] = useState(searchParams.get("entityId") ?? "");

  // List (paginated)
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [entityFilter, setEntityFilter] = useState(searchParams.get("entity") ?? "");
  const [actionFilter, setActionFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [entities, setEntities] = useState<Facet[]>([]);
  const [actions, setActions] = useState<Facet[]>([]);

  const [expandedId, setExpandedId] = useState("");
  const [exporting, setExporting] = useState(false);

  // Retention purge
  const [purgeOpen, setPurgeOpen] = useState(false);
  const [purgeInfo, setPurgeInfo] = useState<PurgeResult | null>(null);
  const [purging, setPurging] = useState(false);

  const filterParams = {
    searchTerm: debouncedSearch || undefined,
    entity: entityFilter || undefined,
    action: actionFilter || undefined,
    entityId: entityIdFilter || undefined,
    from: fromDate || undefined,
    to: toDate || undefined,
  };

  const loadLogs = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/audit-logs", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          entity: entityFilter || undefined,
          action: actionFilter || undefined,
          entityId: entityIdFilter || undefined,
          from: fromDate || undefined,
          to: toDate || undefined,
        },
      });

      const nextMeta = unwrapMeta(res, page, limit);
      const list = unwrapList(res);

      if (list.length === 0 && page > 1 && nextMeta.total > 0) {
        setPage(Math.max(1, Math.ceil(nextMeta.total / limit)));
        return;
      }

      setLogs(list);
      setMeta(nextMeta);
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to load the audit log", "Échec du chargement du journal d'audit"),
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [
    page,
    limit,
    debouncedSearch,
    entityFilter,
    actionFilter,
    entityIdFilter,
    fromDate,
    toDate,
    t,
  ]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    api
      .get("/api/v1/audit-logs/facets")
      .then((res) => {
        setEntities(res?.data?.data?.entities ?? []);
        setActions(res?.data?.data?.actions ?? []);
      })
      .catch(() => undefined);
  }, []);

  // ---------- export ----------

  const exportCsv = async () => {
    setExporting(true);

    try {
      const res = await api.get("/api/v1/audit-logs/export", {
        params: filterParams,
        responseType: "blob",
      });

      const url = URL.createObjectURL(new Blob([res.data], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");

      link.href = url;
      link.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toast.success(t("CSV downloaded", "CSV téléchargé"));
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to export the audit log", "Échec de l'export du journal d'audit"),
        ),
      );
    } finally {
      setExporting(false);
    }
  };

  // ---------- retention purge ----------

  const openPurge = async () => {
    setPurgeOpen(true);
    setPurgeInfo(null);

    try {
      const res = await api.post("/api/v1/audit-logs/purge-expired", { dryRun: true });
      setPurgeInfo(res?.data?.data as PurgeResult);
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t(
            "Failed to check the retention period",
            "Échec de la vérification de la durée de conservation",
          ),
        ),
      );
      setPurgeOpen(false);
    }
  };

  const confirmPurge = async () => {
    setPurging(true);

    try {
      const res = await api.post("/api/v1/audit-logs/purge-expired", { dryRun: false });
      toast.success(
        t(
          `${res?.data?.data?.count ?? 0} old entries deleted`,
          `${res?.data?.data?.count ?? 0} anciennes entrées supprimées`,
        ),
      );
      setPurgeOpen(false);
      await loadLogs();
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to delete the old entries", "Échec de la suppression des anciennes entrées"),
        ),
      );
    } finally {
      setPurging(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setEntityFilter("");
    setActionFilter("");
    setEntityIdFilter("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          icon={<ShieldCheck size={15} />}
          stat={{ label: t("Total", "Total"), value: meta.total.toLocaleString() }}
          eyebrow={t("Administration", "Administration")}
          title={t("Audit Log", "Journal d'audit")}
          subtitle={t(
            "Who changed what and when, with the old and new values. The log is read-only.",
            "Qui a modifié quoi et quand, avec les anciennes et nouvelles valeurs. Le journal est en lecture seule.",
          )}
          actions={
            <>
              <button
                type="button"
                onClick={() => void loadLogs()}
                disabled={loading}
                className={secondaryButton}
              >
                <RefreshCw size={16} />
                {loading ? t("Refreshing...", "Actualisation...") : t("Refresh", "Actualiser")}
              </button>

              <button
                type="button"
                onClick={() => void exportCsv()}
                disabled={exporting}
                className={secondaryButton}
              >
                <Download size={16} />
                {exporting
                  ? t("Exporting...", "Export en cours...")
                  : t("Export CSV", "Exporter en CSV")}
              </button>

              <button type="button" onClick={() => void openPurge()} className={secondaryButton}>
                <Trash2 size={16} />
                {t("Retention", "Conservation")}
              </button>
            </>
          }
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                  {t("All Entries", "Toutes les entrées")}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {meta.total.toLocaleString()} {t("records", "enregistrements")}
                  {entityIdFilter && <> {t("· one record only", "· un seul enregistrement")}</>}
                </p>
              </div>

              <button
                type="button"
                className="text-sm font-medium text-blue-600 hover:underline"
                onClick={clearFilters}
              >
                {t("Clear filters", "Effacer les filtres")}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input
                className={`${inputClass} mt-0`}
                placeholder={t(
                  "Search user, action, record, reason...",
                  "Rechercher utilisateur, action, enregistrement, motif...",
                )}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />

              <select
                className={`${inputClass} mt-0`}
                value={entityFilter}
                onChange={(e) => {
                  setEntityFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t("All entities", "Toutes les entités")}</option>
                {entities.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.value} ({item.count})
                  </option>
                ))}
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t("All actions", "Toutes les actions")}</option>
                {actions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.value.replaceAll("_", " ")} ({item.count})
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
            className={`overflow-x-auto rounded-xl border border-slate-200 transition-opacity ${loading ? "opacity-50" : ""}`}
          >
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Time", "Heure")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("User", "Utilisateur")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Action", "Action")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Entity", "Entité")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Record", "Enregistrement")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Reason", "Motif")}</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => {
                  const rawHref = entityHref(log.entity, log.entityId);
                  const href = rawHref ? dashboardLink(rawHref) : null;

                  return (
                    <Fragment key={log.id}>
                      <tr className="group transition-colors hover:bg-blue-50/50">
                        <td className="whitespace-nowrap px-4 py-4">
                          <button
                            type="button"
                            className="text-left text-slate-700 hover:underline"
                            onClick={() => setExpandedId((prev) => (prev === log.id ? "" : log.id))}
                          >
                            {formatDateTime(log.createdAt)}
                          </button>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-medium text-slate-800">{log.user?.name || "—"}</p>
                          <p className="text-xs text-slate-400">{log.user?.role}</p>
                        </td>
                        <td className="px-4 py-4">
                          <ActionBadge value={log.action} />
                        </td>
                        <td className="px-4 py-4 text-slate-700">{log.entity}</td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            {href ? (
                              <Link
                                href={href}
                                className="font-mono text-xs text-blue-700 hover:underline"
                              >
                                {log.entityId.slice(0, 12)}
                              </Link>
                            ) : (
                              <span className="font-mono text-xs text-slate-500">
                                {log.entityId.slice(0, 12)}
                              </span>
                            )}
                            <button
                              type="button"
                              className="text-xs text-slate-400 hover:text-blue-600"
                              title={t(
                                "Show only this record",
                                "Afficher uniquement cet enregistrement",
                              )}
                              onClick={() => {
                                setEntityFilter(log.entity);
                                setEntityIdFilter(log.entityId);
                                setPage(1);
                              }}
                            >
                              {t("history", "historique")}
                            </button>
                          </div>
                        </td>
                        <td className="max-w-[260px] px-4 py-4 text-slate-600">
                          {log.reason || "—"}
                        </td>
                      </tr>

                      {expandedId === log.id && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={6} className="px-4 py-4">
                            <p className="mb-2 text-xs font-semibold uppercase text-slate-500">
                              {log.entity} · {log.entityId}
                            </p>
                            <DataDiff oldData={log.oldData} newData={log.newData} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}

                {!loading && logs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      {t("No audit entries found.", "Aucune entrée d'audit trouvée.")}
                    </td>
                  </tr>
                )}

                {loading && logs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      {t("Loading the audit log...", "Chargement du journal d'audit...")}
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

      {/* Retention */}
      {purgeOpen && (
        <Modal
          title={t("Retention policy", "Politique de conservation")}
          onClose={() => setPurgeOpen(false)}
        >
          <div className="space-y-4">
            {!purgeInfo ? (
              <p className="text-sm text-slate-500">
                {t(
                  "Checking the retention period...",
                  "Vérification de la durée de conservation...",
                )}
              </p>
            ) : (
              <>
                <p className="rounded-xl bg-blue-50 p-3 text-sm leading-6 text-blue-800">
                  {t("The retention period is", "La durée de conservation est de")}{" "}
                  <strong>
                    {purgeInfo.retentionDays} {t("days", "jours")}
                  </strong>{" "}
                  {t(
                    "(set in the company settings). Entries older than",
                    "(définie dans les paramètres de l'entreprise). Les entrées de plus de",
                  )}{" "}
                  <strong>{formatDateTime(purgeInfo.cutoff)}</strong>{" "}
                  {t("are expired:", "sont expirées :")}{" "}
                  <strong>{purgeInfo.count.toLocaleString()}</strong> {t("entries.", "entrées.")}
                </p>

                {purgeInfo.count > 0 && (
                  <p className="rounded-xl bg-red-50 p-3 text-xs leading-5 text-red-800">
                    {t(
                      "Deleting is permanent and only the owner can do it. Export a CSV first if you need a copy. The purge itself is written to the log.",
                      "La suppression est définitive et seul le propriétaire peut l'effectuer. Exportez d'abord un CSV si vous avez besoin d'une copie. La purge elle-même est inscrite au journal.",
                    )}
                  </p>
                )}
              </>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className={secondaryButton} onClick={() => setPurgeOpen(false)}>
                {t("Close", "Fermer")}
              </button>
              {purgeInfo && purgeInfo.count > 0 && (
                <button
                  type="button"
                  className={dangerButton}
                  disabled={purging}
                  onClick={() => void confirmPurge()}
                >
                  {purging
                    ? t("Deleting...", "Suppression...")
                    : t(
                        `Delete ${purgeInfo.count.toLocaleString()} entries`,
                        `Supprimer ${purgeInfo.count.toLocaleString()} entrées`,
                      )}
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
