"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import {
  ConfirmDialog,
  Pagination,
  PageHeader,
  cardClass,
  emptyMeta,
  errorMessage,
  inputClass,
  secondaryButton,
  smallButton,
  unwrapList,
  unwrapMeta,
  useDebounce,
  type Meta,
} from "@/components/shared/crud-ui";
import api from "@/lib/axios";
import { telLink, whatsappLink } from "@/lib/website";
import { selectCurrentUser } from "@/Redux/Features/Auth/authSlice";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Inbox,
  Mail,
  MessageCircle,
  MessageSquareQuote,
  Phone,
  Trash2,
  RefreshCw,
  Search,
  TrendingUp,
  UserX,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import QuoteRequestDrawer from "./QuoteRequestDrawer";
import {
  QUOTE_API,
  QUOTE_SERVICES,
  QUOTE_STATUSES,
  QuoteStatusBadge,
  SERVICE_LABEL,
  STATUS_LABEL,
  numberText,
  timeAgo,
  type QuoteRequest,
  type QuoteStats,
} from "./quote.shared";

// Dashboard → Quote requests: everything sent from the website's quote form
export default function QuoteRequestList() {
  const { t, lang } = useLang();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const user = useSelector(selectCurrentUser) as {
    id?: string;
    role?: string;
  } | null;
  const isManager = user?.role === "OWNER" || user?.role === "ADMIN";

  const [items, setItems] = useState<QuoteRequest[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [stats, setStats] = useState<QuoteStats | null>(null);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("open");
  const [service, setService] = useState("");
  const [owner, setOwner] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<QuoteRequest | null>(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search);
  const openId = searchParams.get("id");

  const setOpenId = (id: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (id) params.set("id", id);
    else params.delete("id");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

  const load = useCallback(async () => {
    setLoading(true);

    const params: Record<string, string | number> = { page, limit };
    if (debouncedSearch.trim()) params.searchTerm = debouncedSearch.trim();
    if (status === "open") params.open = "true";
    else if (status === "closed") params.open = "false";
    else if (status) params.status = status;
    if (service) params.service = service;
    if (owner === "mine") params.mine = "true";
    if (owner === "none") params.assignedToId = "none";
    if (fromDate) params.fromDate = fromDate;
    if (toDate) params.toDate = toDate;

    try {
      const [list, numbers] = await Promise.all([
        api.get(QUOTE_API, { params }),
        api.get(`${QUOTE_API}/stats`).catch(() => null),
      ]);

      setItems(unwrapList(list));
      setMeta(unwrapMeta(list, page, limit));
      if (numbers) setStats(numbers?.data?.data ?? null);
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t(
            "Failed to load quote requests",
            "Échec du chargement des demandes",
          ),
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [
    page,
    limit,
    debouncedSearch,
    status,
    service,
    owner,
    fromDate,
    toDate,
    t,
  ]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      await api.delete(`${QUOTE_API}/${deleteTarget.id}`);
      toast.success(t("Quote request deleted", "Demande supprimée"));
      if (openId === deleteTarget.id) setOpenId(null);
      setDeleteTarget(null);
      void load();
    } catch (error) {
      toast.error(
        errorMessage(error, t("Delete failed", "Échec de la suppression")),
      );
    } finally {
      setDeleting(false);
    }
  };

  const tiles = [
    {
      icon: Inbox,
      label: t("New requests", "Nouvelles demandes"),
      value: stats?.newCount ?? 0,
      hint: t(
        `${stats?.newThisWeek ?? 0} this week`,
        `${stats?.newThisWeek ?? 0} cette semaine`,
      ),
      color: "bg-pink-50 text-pink-600",
      onClick: () => {
        setStatus("NEW");
        setPage(1);
      },
    },
    {
      icon: CalendarClock,
      label: t("To follow up", "À traiter"),
      value: stats?.open ?? 0,
      hint: t("new + contacted + quoted", "nouvelles + contactées + devis"),
      color: "bg-amber-50 text-amber-600",
      onClick: () => {
        setStatus("open");
        setPage(1);
      },
    },
    {
      icon: UserX,
      label: t("Not assigned", "Non attribuées"),
      value: stats?.unassigned ?? 0,
      hint: t(
        "open requests without an owner",
        "demandes ouvertes sans responsable",
      ),
      color: "bg-rose-50 text-rose-600",
      onClick: () => {
        setOwner("none");
        setStatus("open");
        setPage(1);
      },
    },
    {
      icon: TrendingUp,
      label: t("Won (30 days)", "Gagnées (30 jours)"),
      value: `${stats?.conversionRate ?? 0}%`,
      hint: t(
        `${stats?.wonLast30Days ?? 0} of ${stats?.last30Days ?? 0} requests`,
        `${stats?.wonLast30Days ?? 0} sur ${stats?.last30Days ?? 0} demandes`,
      ),
      color: "bg-emerald-50 text-emerald-600",
      onClick: () => {
        setStatus("WON");
        setPage(1);
      },
    },
  ];

  const statusTabs: { value: string; label: string; count?: number }[] = [
    {
      value: "open",
      label: t("To follow up", "À traiter"),
      count: stats?.open,
    },
    ...QUOTE_STATUSES.map((value) => ({
      value,
      label: t(...STATUS_LABEL[value]),
      count: stats?.byStatus?.[value],
    })),
    { value: "", label: t("All", "Toutes"), count: stats?.total },
  ];

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          icon={<MessageSquareQuote size={15} />}
          eyebrow={t("Sales", "Ventes")}
          title={t("Quote requests", "Demandes de cotation")}
          subtitle={t(
            "Requests sent from the website. Call the client, send a price, then mark the request won or lost.",
            "Demandes envoyées depuis le site. Appelez le client, envoyez un prix, puis marquez la demande gagnée ou perdue.",
          )}
          stat={{
            label: t("Total", "Total"),
            value: (stats?.total ?? meta.total).toLocaleString(),
          }}
          actions={
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className={secondaryButton}
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              {t("Refresh", "Actualiser")}
            </button>
          }
        />

        {/* numbers */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.label}
                type="button"
                onClick={tile.onClick}
                className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-[0_4px_24px_rgba(15,23,42,0.045)] transition hover:-translate-y-0.5 hover:border-pink-200 hover:shadow-[0_10px_30px_rgba(35,132,198,0.12)]"
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tile.color}`}
                >
                  <Icon size={22} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-slate-500">
                    {tile.label}
                  </span>
                  <span className="block text-2xl font-bold leading-8 text-slate-800">
                    {tile.value}
                  </span>
                  <span className="block truncate text-[11px] text-slate-400">
                    {tile.hint}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className={cardClass}>
          {/* status tabs */}
          <div className="-mx-1 mb-5 flex gap-1 overflow-x-auto px-1 pb-1">
            {statusTabs.map((tab) => {
              const active = status === tab.value;
              return (
                <button
                  key={tab.value || "all"}
                  type="button"
                  onClick={() => {
                    setStatus(tab.value);
                    setPage(1);
                  }}
                  className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-bold transition ${
                    active
                      ? "bg-gradient-to-r from-[#e5007d] to-[#ff3d9e] text-white shadow-md shadow-pink-500/25"
                      : "bg-slate-50 text-slate-600 hover:bg-pink-50 hover:text-[#e5007d]"
                  }`}
                >
                  {tab.label}
                  {typeof tab.count === "number" && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        active
                          ? "bg-white/25 text-white"
                          : "bg-white text-slate-500"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* filters */}
          <div className="mb-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <div className="relative xl:col-span-2">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                className={`${inputClass} mt-0 pl-10`}
                placeholder={t(
                  "Search number, name, phone, email, route...",
                  "Rechercher numéro, nom, téléphone, e-mail, trajet...",
                )}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className={`${inputClass} mt-0`}
              value={service}
              onChange={(e) => {
                setService(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("All services", "Tous les services")}</option>
              {QUOTE_SERVICES.map((value) => (
                <option key={value} value={value}>
                  {t(...SERVICE_LABEL[value])}
                </option>
              ))}
            </select>

            <select
              className={`${inputClass} mt-0`}
              value={owner}
              onChange={(e) => {
                setOwner(e.target.value);
                setPage(1);
              }}
            >
              <option value="">
                {t("Everyone's requests", "Toutes les personnes")}
              </option>
              <option value="mine">
                {t("Assigned to me", "Attribuées à moi")}
              </option>
              <option value="none">
                {t("Not assigned", "Non attribuées")}
              </option>
            </select>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                className={`${inputClass} mt-0 px-2.5`}
                value={fromDate}
                aria-label={t("From date", "Du")}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
              />
              <input
                type="date"
                className={`${inputClass} mt-0 px-2.5`}
                value={toDate}
                aria-label={t("To date", "Au")}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          {/* table */}
          <div
            className={`overflow-x-auto rounded-xl border border-slate-200 transition-opacity ${loading ? "opacity-50" : ""}`}
          >
            <table className="w-full min-w-[1180px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Request", "Demande")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Client", "Client")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Service / Route", "Service / Trajet")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Weight", "Poids")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Status", "Statut")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Handled by", "Responsable")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Actions", "Actions")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className={`group cursor-pointer transition-colors hover:bg-blue-50/50 ${
                      openId === item.id ? "bg-pink-50/70" : ""
                    }`}
                    onClick={() => setOpenId(item.id)}
                  >
                    <td className="px-4 py-4">
                      <p className="flex items-center gap-2 whitespace-nowrap font-semibold text-blue-700">
                        {item.status === "NEW" && (
                          <span
                            className="h-2 w-2 rounded-full bg-[#00bfe0]"
                            title={t("New", "Nouvelle")}
                          />
                        )}
                        {item.quoteNumber}
                      </p>
                      <p
                        className="text-xs text-slate-400"
                        title={new Date(item.createdAt).toLocaleString()}
                      >
                        {timeAgo(item.createdAt, lang)}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <p className="font-medium text-slate-800">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {[item.companyName, item.phone]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <p className="font-medium text-slate-700">
                        {t(...SERVICE_LABEL[item.service])}
                      </p>
                      <p className="flex items-center gap-1.5 whitespace-nowrap text-xs text-slate-500">
                        {item.origin || "—"}
                        <ArrowRight size={12} className="text-slate-300" />
                        {item.destination || "—"}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-right font-medium tabular-nums text-slate-700">
                      {item.weightKg ? `${numberText(item.weightKg)} kg` : "—"}
                    </td>

                    <td className="px-4 py-4">
                      <QuoteStatusBadge status={item.status} />
                      {item.customer && (
                        <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                          <CheckCircle2 size={12} />
                          {item.customer.customerNumber}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4">
                      {item.assignedTo ? (
                        <span className="inline-flex items-center gap-2 text-slate-700">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-pink-100 text-[11px] font-bold text-[#e5007d]">
                            {item.assignedTo.name.slice(0, 1).toUpperCase()}
                          </span>
                          <span className="max-w-[130px] truncate">
                            {item.assignedTo.name}
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-slate-400">
                          {t("Nobody yet", "Personne")}
                        </span>
                      )}
                    </td>

                    <td
                      className="px-4 py-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex flex-nowrap items-center justify-end gap-1.5">
                        <a
                          href={telLink(item.phone)}
                          title={t("Call", "Appeler")}
                          className={`${smallButton} bg-white px-2 text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-pink-50 hover:text-[#e5007d]`}
                        >
                          <Phone size={14} />
                        </a>
                        <a
                          href={whatsappLink(item.phone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="WhatsApp"
                          className={`${smallButton} bg-white px-2 text-emerald-600 ring-1 ring-inset ring-slate-200 hover:bg-emerald-50`}
                        >
                          <MessageCircle size={14} />
                        </a>
                        {item.email && (
                          <a
                            href={`mailto:${item.email}?subject=${encodeURIComponent(`${t("Your quote", "Votre cotation")} ${item.quoteNumber}`)}`}
                            title="Email"
                            className={`${smallButton} bg-white px-2 text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-pink-50 hover:text-[#e5007d]`}
                          >
                            <Mail size={14} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setOpenId(item.id)}
                          className={`${smallButton} bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 hover:bg-blue-600 hover:text-white hover:ring-blue-600`}
                        >
                          {t("Open", "Ouvrir")}
                        </button>
                        {isManager && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            title={t("Delete", "Supprimer")}
                            aria-label={t("Delete", "Supprimer")}
                            className={`${smallButton} bg-rose-50 px-2 text-rose-600 ring-1 ring-inset ring-rose-100 hover:bg-rose-600 hover:text-white hover:ring-rose-600`}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-16 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                          <Inbox size={26} />
                        </span>
                        <p className="mt-3 font-semibold text-slate-700">
                          {t("No quote requests here", "Aucune demande ici")}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {t(
                            "Requests from the website form will appear in this list.",
                            "Les demandes du formulaire du site apparaîtront dans cette liste.",
                          )}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}

                {loading && items.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center text-slate-500"
                    >
                      {t(
                        "Loading quote requests...",
                        "Chargement des demandes...",
                      )}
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

      {openId && (
        <QuoteRequestDrawer
          id={openId}
          currentUser={user}
          isManager={isManager}
          onClose={() => setOpenId(null)}
          onChanged={() => void load()}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`${t("Delete", "Supprimer")} ${deleteTarget.quoteNumber}`}
          message={t(
            "Delete this quote request? This cannot be undone. Use it for spam and test entries; mark real requests as lost instead.",
            "Supprimer cette demande ? Action irréversible. À utiliser pour le spam et les tests ; marquez plutôt les vraies demandes comme perdues.",
          )}
          loading={deleting}
          onConfirm={() => void remove()}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
