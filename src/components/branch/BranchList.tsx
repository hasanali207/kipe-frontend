"use client";

import { ActiveBadge, errorMessage } from "@/components/shared/crud-ui";
import api from "@/lib/axios";

import { useLang } from "../Homepages/LanguageProvider";
import { type Branch } from "./branch.shared";

import {
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Mail,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  UserRound,
} from "lucide-react";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

type BranchRow = Branch & {
  _count?: {
    staff?: number;
    locations?: number;
  };
};

type Meta = {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
};

const initialMeta: Meta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPage: 0,
};

function getList(response: any): BranchRow[] {
  const root = response?.data;

  if (Array.isArray(root?.data)) return root.data;
  if (Array.isArray(root?.data?.data)) return root.data.data;
  if (Array.isArray(root)) return root;

  return [];
}

function getMeta(response: any, page: number, limit: number): Meta {
  const root = response?.data;
  const data = root?.data;
  const meta = root?.meta ?? data?.meta ?? {};

  const total = Number(meta.total ?? meta.totalCount ?? 0);
  const currentPage = Number(meta.page ?? page);
  const currentLimit = Number(meta.limit ?? limit);

  return {
    page: currentPage,
    limit: currentLimit,
    total,
    totalPage: Number(
      meta.totalPage ??
        meta.totalPages ??
        Math.ceil(total / Math.max(currentLimit, 1)),
    ),
  };
}

function TypeBadge({ value }: { value: string }) {
  const colors: Record<string, string> = {
    BRANCH: "border-blue-100 bg-blue-50 text-blue-700",
    HUB: "border-violet-100 bg-violet-50 text-violet-700",
    WAREHOUSE: "border-amber-100 bg-amber-50 text-amber-700",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
        colors[value] ?? "border-slate-200 bg-slate-50 text-slate-600"
      }`}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
        <Building2 size={30} />
      </div>
      <h3 className="font-bold text-slate-700">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-slate-400">{description}</p>
    </div>
  );
}

export default function BranchList() {
  const { t } = useLang();

  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [meta, setMeta] = useState<Meta>(initialMeta);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState("");
  const [expandedId, setExpandedId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<BranchRow | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const basePath = "/dashboard";
  // Search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  // Fetch branches
  useEffect(() => {
    let cancelled = false;

    const loadBranches = async () => {
      setLoading(true);

      try {
        const params: Record<string, string | number> = {
          page,
          limit,
        };

        if (debouncedSearch) params.searchTerm = debouncedSearch;
        if (typeFilter) params.type = typeFilter;
        if (statusFilter) params.isActive = statusFilter;

        const res = await api.get("/api/v1/branches", { params });

        if (cancelled) return;

        setBranches(getList(res));
        setMeta(getMeta(res, page, limit));
      } catch (error: any) {
        if (!cancelled) {
          toast.error(
            errorMessage(
              error,
              t("Failed to load branches", "Échec du chargement des agences"),
            ),
          );
          setBranches([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadBranches();

    return () => {
      cancelled = true;
    };
  }, [page, limit, debouncedSearch, typeFilter, statusFilter, reloadKey, t]);

  const refresh = () => setReloadKey((prev) => prev + 1);

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setTypeFilter("");
    setStatusFilter("");
    setPage(1);
  };

  const toggleActive = async (branch: BranchRow) => {
    const nextStatus = !branch.isActive;

    setProcessingId(branch.id);

    try {
      await api.patch(`/api/v1/branches/${branch.id}`, {
        isActive: nextStatus,
      });

      toast.success(
        nextStatus
          ? t("Branch activated successfully", "Agence activée avec succès")
          : t(
              "Branch deactivated successfully",
              "Agence désactivée avec succès",
            ),
      );

      refresh();
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t(
            "Failed to update branch status",
            "Échec de la mise à jour du statut",
          ),
        ),
      );
    } finally {
      setProcessingId("");
    }
  };

  const deleteBranch = async () => {
    if (!deleteTarget) return;

    setProcessingId(deleteTarget.id);

    try {
      await api.delete(`/api/v1/branches/${deleteTarget.id}`);

      toast.success(
        t("Branch deleted successfully", "Agence supprimée avec succès"),
      );

      setDeleteTarget(null);

      if (branches.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        refresh();
      }
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to delete branch", "Échec de la suppression de l'agence"),
        ),
      );
    } finally {
      setProcessingId("");
    }
  };

  const startRecord = meta.total === 0 ? 0 : (page - 1) * limit + 1;
  const endRecord = Math.min(page * limit, meta.total);

  const pageNumbers = useMemo(() => {
    const totalPages = Math.max(meta.totalPage, 1);
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);

    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }, [meta.totalPage, page]);

  return (
    <div className="min-h-screen w-full space-y-6 bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      {/* Page Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#142D5B] via-[#1D4380] to-[#2563A6] p-5 shadow-lg shadow-blue-900/10 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-24 right-40 h-52 w-52 rounded-full bg-white/5 blur-2xl" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-blue-100">
              <Building2 size={15} />
              <span className="text-[11px] font-bold uppercase tracking-[0.2em]">
                {t("OPERATIONS MANAGEMENT", "GESTION DES OPÉRATIONS")}
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {t("Branches & Hubs", "Agences et centres")}
            </h1>

            <p className="mt-2 max-w-xl text-sm text-blue-100/80">
              {t(
                "Manage your branches, hubs and warehouses from one central workspace.",
                "Gérez vos agences, centres et entrepôts depuis un espace centralisé.",
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md">
              <p className="text-xs text-blue-100">
                {t("Total Branches", "Total des agences")}
              </p>
              <p className="mt-1 text-2xl font-bold text-white">
                {meta.total.toLocaleString()}
              </p>
            </div>

            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              {t("Refresh", "Actualiser")}
            </button>
          </div>
        </div>
      </div>

      {/* Branch List */}
      <section className="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.045)]">
        {/* List Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-7">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-lg shadow-indigo-500/20">
              <Building2 size={22} />
            </div>

            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-800">
                {t("All Branches", "Toutes les agences")}
              </h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                {t(
                  "View and manage all registered branches.",
                  "Consultez et gérez toutes les agences enregistrées.",
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
              {meta.total.toLocaleString()} {t("Records", "Enregistrements")}
            </span>

            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              <RotateCcw size={14} />
              {t("Clear Filters", "Effacer les filtres")}
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-7">
          {/* Search and Filters */}
          <div className="mb-6 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                placeholder={t(
                  "Search branches...",
                  "Rechercher des agences...",
                )}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("All Types", "Tous les types")}</option>
              <option value="BRANCH">BRANCH</option>
              <option value="HUB">HUB</option>
              <option value="WAREHOUSE">WAREHOUSE</option>
            </select>

            <select
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("All Statuses", "Tous les statuts")}</option>
              <option value="true">{t("Active", "Actif")}</option>
              <option value="false">{t("Inactive", "Inactif")}</option>
            </select>

            <select
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              value={String(limit)}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value="10">10 {t("per page", "par page")}</option>
              <option value="20">20 {t("per page", "par page")}</option>
              <option value="50">50 {t("per page", "par page")}</option>
              <option value="100">100 {t("per page", "par page")}</option>
            </select>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full border text-sm min-w-[800px]">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 border-r py-4">
                    {t("Branch", "Agence")}
                  </th>
                  <th className="px-4 border-r py-4">{t("Code", "Code")}</th>
                  <th className="px-4 border-r py-4">{t("Type", "Type")}</th>
                  <th className="px-4 border-r py-4">
                    {t("Location", "Emplacement")}
                  </th>
                  <th className="px-4 border-r py-4">
                    {t("Contact", "Contact")}
                  </th>
                  <th className="px-4 border-r py-4">
                    {t("Staff / Locations", "Personnel / Sites")}
                  </th>
                  <th className="px-4 border-r py-4">
                    {t("Status", "Statut")}
                  </th>
                  <th className="px-4 py-4 text-right">
                    {t("Actions", "Actions")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {branches.map((branch) => (
                  <Fragment key={branch.id}>
                    <tr className="group transition-colors hover:bg-blue-50/50">
                      <td className="px-4 py-4 border-r">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition group-hover:bg-blue-100 group-hover:text-blue-700">
                            <Building2 size={18} />
                          </div>

                          <div>
                            <p className="font-bold text-slate-800">
                              {branch.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {branch.city}, {branch.country}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 border-r">
                        <span className="rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1.5 text-xs font-bold tracking-wide text-blue-700">
                          {branch.code}
                        </span>
                      </td>

                      <td className="px-4 py-4 border-r">
                        <TypeBadge value={branch.type} />
                      </td>

                      <td className="px-4 py-4 border-r">
                        <div className="flex items-center gap-2 text-slate-600">
                          <MapPin
                            size={14}
                            className="shrink-0 text-slate-400"
                          />
                          <span className="font-medium">{branch.city}</span>
                        </div>
                        <p className="mt-1 pl-5 text-xs text-slate-400">
                          {branch.country}
                        </p>
                      </td>

                      <td className="px-4 py-4 border-r">
                        <div className="space-y-1.5">
                          {branch.phone && (
                            <p className="flex items-center gap-2 text-xs font-medium text-slate-600">
                              <Phone size={13} className="text-slate-400" />
                              {branch.phone}
                            </p>
                          )}
                          {branch.email && (
                            <p className="flex items-center gap-2 text-xs text-slate-500">
                              <Mail size={13} className="text-slate-400" />
                              {branch.email}
                            </p>
                          )}
                          {!branch.phone && !branch.email && (
                            <span className="text-slate-400">—</span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4 border-r">
                        <div className="flex items-center gap-2">
                          <span
                            title={t("Staff", "Personnel")}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-xs font-bold text-blue-700"
                          >
                            <UserRound size={12} />
                            {branch._count?.staff ?? 0}
                          </span>

                          <span
                            title={t("Locations", "Sites")}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-xs font-bold text-indigo-700"
                          >
                            <MapPin size={12} />
                            {branch._count?.locations ?? 0}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4 border-r">
                        <ActiveBadge active={branch.isActive} />
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            title={t("View details", "Voir les détails")}
                            onClick={() =>
                              setExpandedId((prev) =>
                                prev === branch.id ? "" : branch.id,
                              )
                            }
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                          >
                            {expandedId === branch.id ? (
                              <ChevronDown size={16} />
                            ) : (
                              <Eye size={16} />
                            )}
                          </button>

                          <Link
                            href={`${basePath}/branches/${branch.id}/edit`}
                            title={t("Edit branch", "Modifier l'agence")}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-600 transition hover:border-blue-300 hover:bg-blue-600 hover:text-white"
                          >
                            <Pencil size={15} />
                          </Link>

                          <button
                            type="button"
                            title={
                              branch.isActive
                                ? t("Deactivate", "Désactiver")
                                : t("Activate", "Activer")
                            }
                            disabled={processingId === branch.id}
                            onClick={() => void toggleActive(branch)}
                            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition disabled:opacity-50 ${
                              branch.isActive
                                ? "border-amber-100 bg-amber-50 text-amber-600 hover:bg-amber-500 hover:text-white"
                                : "border-emerald-100 bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white"
                            }`}
                          >
                            {processingId === branch.id ? (
                              <RefreshCw size={15} className="animate-spin" />
                            ) : (
                              <RefreshCw size={15} />
                            )}
                          </button>

                          <button
                            type="button"
                            title={t("Delete", "Supprimer")}
                            disabled={processingId === branch.id}
                            onClick={() => setDeleteTarget(branch)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-100 bg-rose-50 text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {expandedId === branch.id && (
                      <tr
                        key={`${branch.id}-details`}
                        className="bg-slate-50/80"
                      >
                        <td colSpan={8} className="px-5 py-5">
                          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            {[
                              {
                                label: t("Address", "Adresse"),
                                value: branch.address,
                              },
                              {
                                label: t(
                                  "Contact Person",
                                  "Personne à contacter",
                                ),
                                value: branch.contactPerson,
                              },
                              {
                                label: t("Email", "E-mail"),
                                value: branch.email,
                              },
                              {
                                label: t("Phone", "Téléphone"),
                                value: branch.phone,
                              },
                            ].map((item) => (
                              <div
                                key={item.label}
                                className="rounded-xl border border-slate-200 bg-white p-4"
                              >
                                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  {item.label}
                                </p>
                                <p className="break-words text-sm font-semibold text-slate-700">
                                  {item.value || "—"}
                                </p>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}

                {!loading && branches.length === 0 && (
                  <tr>
                    <td colSpan={8}>
                      <EmptyState
                        title={t("No branches found", "Aucune agence trouvée")}
                        description={t(
                          "Try changing your search or filters.",
                          "Essayez de modifier votre recherche ou vos filtres.",
                        )}
                      />
                    </td>
                  </tr>
                )}

                {loading && branches.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-3 text-sm text-slate-500">
                        <RefreshCw
                          size={22}
                          className="animate-spin text-blue-500"
                        />
                        {t("Loading branches...", "Chargement des agences...")}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500">
              {t("Showing", "Affichage")}{" "}
              <span className="font-bold text-slate-700">{startRecord}</span>{" "}
              {t("to", "à")}{" "}
              <span className="font-bold text-slate-700">{endRecord}</span>{" "}
              {t("of", "sur")}{" "}
              <span className="font-bold text-slate-700">{meta.total}</span>{" "}
              {t("branches", "agences")}
            </p>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>

              {pageNumbers.map((number) => (
                <button
                  type="button"
                  key={number}
                  disabled={loading}
                  onClick={() => setPage(number)}
                  className={`h-9 min-w-9 rounded-lg px-3 text-xs font-bold transition ${
                    page === number
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                  }`}
                >
                  {number}
                </button>
              ))}

              <button
                type="button"
                disabled={loading || page >= Math.max(meta.totalPage, 1)}
                onClick={() =>
                  setPage((prev) =>
                    Math.min(Math.max(meta.totalPage, 1), prev + 1),
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="border-b border-slate-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <Trash2 size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">
                    {t("Delete Branch", "Supprimer l'agence")}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {deleteTarget.code}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 py-5">
              <p className="text-sm leading-6 text-slate-600">
                {t(
                  `Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone. If this branch has related records, the server may prevent deletion.`,
                  `Voulez-vous vraiment supprimer "${deleteTarget.name}" ? Cette action est irréversible. Si cette agence possède des données associées, le serveur peut empêcher sa suppression.`,
                )}
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              <button
                type="button"
                disabled={processingId === deleteTarget.id}
                onClick={() => setDeleteTarget(null)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
              >
                {t("Cancel", "Annuler")}
              </button>

              <button
                type="button"
                disabled={processingId === deleteTarget.id}
                onClick={() => void deleteBranch()}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-bold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-700 disabled:opacity-50"
              >
                {processingId === deleteTarget.id ? (
                  <RefreshCw size={15} className="animate-spin" />
                ) : (
                  <Trash2 size={15} />
                )}
                {t("Delete Branch", "Supprimer l'agence")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
