"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  Field,
  Meta,
  Modal,
  PageHeader,
  Pagination,
  buttonClass,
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
import {
  Building2,
  Check,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  UserPlus,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useLang } from "../Homepages/LanguageProvider";

const API = "/api/v1/account-requests";
const CUSTOMER_BASE_PATH = "/dashboard/customers";

type Status = "PENDING" | "APPROVED" | "REJECTED";

type AccountRequest = {
  id: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  monthlyVolume?: string | null;
  notes?: string | null;
  status: Status;
  rejectReason?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  customer?: { id: string; customerNumber: string; name: string } | null;
  reviewedBy?: { id: string; name: string } | null;
};

type MatchingCustomer = {
  id: string;
  customerNumber: string;
  name: string;
  companyName?: string | null;
  email?: string | null;
  phone: string;
  city?: string | null;
  userId?: string | null;
  _count: { sentShipments: number; receivedShipments: number };
};

type Detail = AccountRequest & { matchingCustomers: MatchingCustomer[] };

const TABS: { value: Status; label: [en: string, fr: string] }[] = [
  { value: "PENDING", label: ["Pending", "En attente"] },
  { value: "APPROVED", label: ["Approved", "Approuvées"] },
  { value: "REJECTED", label: ["Rejected", "Refusées"] },
];

const STATUS_STYLE: Record<Status, string> = {
  PENDING: "bg-amber-50 text-amber-700",
  APPROVED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-slate-100 text-slate-600",
};

const daysAgo = (value: string) => {
  const days = Math.floor(
    (Date.now() - new Date(value).getTime()) / 86_400_000,
  );
  return days <= 0 ? "today" : days === 1 ? "1 day ago" : `${days} days ago`;
};

export default function AccountRequestList() {
  const { t } = useLang();
  const customerBasePath = useDashboardPath(CUSTOMER_BASE_PATH);

  const searchParams = useSearchParams();

  const [status, setStatus] = useState<Status>("PENDING");
  const [rows, setRows] = useState<AccountRequest[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [counts, setCounts] = useState<Record<Status, number>>({
    PENDING: 0,
    APPROVED: 0,
    REJECTED: 0,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);

  // review modal
  const [detail, setDetail] = useState<Detail | null>(null);
  const [linkTo, setLinkTo] = useState(""); // "" = new customer
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [notify, setNotify] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get(API, {
        params: {
          status,
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
        },
      });

      setRows(unwrapList(res) as AccountRequest[]);
      setMeta(unwrapMeta(res, page, limit));
      if (res?.data?.meta?.counts) setCounts(res.data.meta.counts);
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t(
            "Failed to load account requests",
            "Échec du chargement des demandes de compte",
          ),
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [status, page, limit, debouncedSearch, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const openDetail = useCallback(
    async (id: string) => {
      try {
        const res = await api.get(`${API}/${id}`);
        const data: Detail = res.data.data;

        setDetail(data);
        setRejecting(false);
        setReason("");
        setNotify(true);

        // preselect a customer with the same email, if exactly one
        const sameEmail = data.matchingCustomers.filter(
          (item) => item.email?.toLowerCase() === data.email.toLowerCase(),
        );
        setLinkTo(sameEmail.length === 1 ? sameEmail[0].id : "");
      } catch (error) {
        toast.error(
          errorMessage(
            error,
            t(
              "Failed to load the request",
              "Échec du chargement de la demande",
            ),
          ),
        );
      }
    },
    [t],
  );

  // link from the "new request" email: /dashboard/account-requests?id=...
  useEffect(() => {
    const id = searchParams.get("id");
    if (id) void openDetail(id);
  }, [searchParams, openDetail]);

  const approve = async () => {
    if (!detail) return;
    setSaving(true);

    try {
      const res = await api.post(
        `${API}/${detail.id}/approve`,
        linkTo ? { customerId: linkTo } : {},
      );

      if (res?.data?.data?.inviteError)
        toast.error(res.data.message, { duration: 8000 });
      else toast.success(res?.data?.message || t("Approved", "Approuvée"));

      setDetail(null);
      void load();
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t(
            "Could not approve the request",
            "Impossible d'approuver la demande",
          ),
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const reject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setSaving(true);

    try {
      await api.post(`${API}/${detail.id}/reject`, {
        reason: reason || undefined,
        notify,
      });
      toast.success(t("Request rejected", "Demande refusée"));
      setDetail(null);
      void load();
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t("Could not reject the request", "Impossible de refuser la demande"),
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          eyebrow={t("Customers", "Clients")}
          title={t("Account Requests", "Demandes de compte")}
          subtitle={t(
            "Businesses that asked for an account on the website. Approve to create the customer and email them a portal invite.",
            "Entreprises ayant demandé un compte sur le site. Approuvez pour créer le client et lui envoyer une invitation au portail.",
          )}
          actions={
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className={secondaryButton}
            >
              <RefreshCw size={16} />
              {loading
                ? t("Refreshing...", "Actualisation...")
                : t("Refresh", "Actualiser")}
            </button>
          }
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
              {TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => {
                    setStatus(tab.value);
                    setPage(1);
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                    status === tab.value
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {t(...tab.label)}
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
                      tab.value === "PENDING" && counts.PENDING > 0
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {counts[tab.value]}
                  </span>
                </button>
              ))}
            </div>

            <input
              className={`${inputClass} mt-0 sm:max-w-xs`}
              placeholder={t(
                "Search business, name, email, phone",
                "Rechercher entreprise, nom, e-mail, téléphone",
              )}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div
            className={`overflow-x-auto transition-opacity ${loading ? "opacity-50" : ""}`}
          >
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Business", "Entreprise")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Contact", "Contact")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Location", "Localisation")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Shipments / month", "Expéditions / mois")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {status === "PENDING"
                      ? t("Received", "Reçue")
                      : t("Reviewed", "Traitée")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Actions", "Actions")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-900">
                        {row.businessName}
                      </p>
                      {row.customer && (
                        <Link
                          href={`${customerBasePath}/${row.customer.id}`}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          {row.customer.customerNumber}
                        </Link>
                      )}
                      {row.status === "REJECTED" && row.rejectReason && (
                        <p className="text-xs text-slate-400">
                          {row.rejectReason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-slate-800">{row.contactName}</p>
                      <p className="text-xs text-slate-500">{row.email}</p>
                      <p className="text-xs text-slate-500">{row.phone}</p>
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      {[row.city, row.state, row.zip]
                        .filter(Boolean)
                        .join(", ")}
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      {row.monthlyVolume || "—"}
                    </td>
                    <td className="px-4 py-4">
                      {status === "PENDING" ? (
                        <>
                          <p className="text-slate-700">
                            {formatDate(row.createdAt)}
                          </p>
                          <p className="text-xs text-slate-400">
                            {daysAgo(row.createdAt)}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-slate-700">
                            {row.reviewedAt ? formatDate(row.reviewedAt) : "—"}
                          </p>
                          <p className="text-xs text-slate-400">
                            {row.reviewedBy?.name}
                          </p>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => void openDetail(row.id)}
                        className={`${smallButton} ${
                          row.status === "PENDING"
                            ? "bg-blue-50 text-blue-700 hover:bg-blue-100"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {row.status === "PENDING"
                          ? t("Review", "Examiner")
                          : t("View", "Voir")}
                      </button>
                    </td>
                  </tr>
                ))}

                {!loading && rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      {status === "PENDING"
                        ? t(
                            "No requests waiting for review.",
                            "Aucune demande en attente.",
                          )
                        : t("Nothing here yet.", "Rien pour le moment.")}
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

      {detail && (
        <Modal title={detail.businessName} onClose={() => setDetail(null)}>
          <div className="space-y-5">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[detail.status]}`}
              >
                {detail.status}
              </span>
              <span className="text-xs text-slate-400">
                {t("Received", "Reçue")} {formatDate(detail.createdAt)}
              </span>
            </div>

            {/* applicant */}
            <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm sm:grid-cols-2">
              <p className="flex items-center gap-2 text-slate-800">
                <Building2 size={15} className="text-slate-400" />{" "}
                {detail.contactName}
              </p>
              <p className="flex items-center gap-2 text-slate-800">
                <Mail size={15} className="text-slate-400" /> {detail.email}
              </p>
              <p className="flex items-center gap-2 text-slate-800">
                <Phone size={15} className="text-slate-400" /> {detail.phone}
              </p>
              <p className="flex items-center gap-2 text-slate-800">
                <MapPin size={15} className="text-slate-400" />
                {[detail.street, detail.city, detail.state, detail.zip]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              <p className="text-slate-600 sm:col-span-2">
                {t("Shipments per month:", "Expéditions par mois :")}{" "}
                <strong>
                  {detail.monthlyVolume || t("not given", "non précisé")}
                </strong>
              </p>
              {detail.notes && (
                <p className="whitespace-pre-line text-slate-600 sm:col-span-2">
                  {detail.notes}
                </p>
              )}
            </div>

            {detail.status === "PENDING" && !rejecting && (
              <>
                {/* who to link */}
                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-800">
                    {t("Customer record", "Fiche client")}
                  </p>

                  <label className="mb-2 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                    <input
                      type="radio"
                      className="mt-1"
                      checked={linkTo === ""}
                      onChange={() => setLinkTo("")}
                    />
                    <span className="text-sm">
                      <span className="flex items-center gap-1.5 font-medium text-slate-800">
                        <UserPlus size={15} />{" "}
                        {t("Create a new customer", "Créer un nouveau client")}
                      </span>
                      <span className="text-xs text-slate-500">
                        {t(
                          "Uses the details above. If a customer already has this email, they are linked instead.",
                          "Utilise les informations ci-dessus. Si un client a déjà cet e-mail, il est lié à la place.",
                        )}
                      </span>
                    </span>
                  </label>

                  {detail.matchingCustomers.length > 0 && (
                    <p className="mb-2 mt-3 text-xs font-medium uppercase text-slate-500">
                      {t(
                        "Possible existing customers (same email or phone)",
                        "Clients existants possibles (même e-mail ou téléphone)",
                      )}
                    </p>
                  )}

                  {detail.matchingCustomers.map((item) => {
                    const differentEmail =
                      !!item.email &&
                      item.email.toLowerCase() !== detail.email.toLowerCase();

                    return (
                      <label
                        key={item.id}
                        className={`mb-2 flex items-start gap-3 rounded-xl border border-slate-200 p-3 ${
                          differentEmail
                            ? "opacity-60"
                            : "cursor-pointer hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="radio"
                          className="mt-1"
                          disabled={differentEmail}
                          checked={linkTo === item.id}
                          onChange={() => setLinkTo(item.id)}
                        />
                        <span className="text-sm">
                          <span className="font-medium text-slate-800">
                            {t("Link to", "Lier à")} {item.name}
                            {item.companyName
                              ? ` (${item.companyName})`
                              : ""} · {item.customerNumber}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {item.email || t("no email", "pas d'e-mail")} ·{" "}
                            {item.phone}
                            {item.city ? ` · ${item.city}` : ""} ·{" "}
                            {item._count.sentShipments +
                              item._count.receivedShipments}{" "}
                            {t("shipments", "expéditions")}
                            {item.userId
                              ? t(
                                  " · already has a login",
                                  " · a déjà un accès",
                                )
                              : ""}
                          </span>
                          {differentEmail && (
                            <span className="block text-xs text-amber-700">
                              {t(
                                "Different email on file. Update the customer first to link.",
                                "E-mail différent dans la fiche. Mettez d'abord le client à jour pour le lier.",
                              )}
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>

                <p className="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">
                  {t("Approving emails", "L'approbation envoie à")}{" "}
                  {detail.email}{" "}
                  {t(
                    "a link to set their password. They can then sign in and see their shipments, invoices and payments.",
                    "un lien pour créer son mot de passe. Il pourra ensuite se connecter et voir ses expéditions, factures et paiements.",
                  )}
                </p>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRejecting(true)}
                    className={secondaryButton}
                    disabled={saving}
                  >
                    <X size={16} /> {t("Reject", "Refuser")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void approve()}
                    className={buttonClass}
                    disabled={saving}
                  >
                    <Check size={16} />{" "}
                    {saving
                      ? t("Approving...", "Approbation...")
                      : t(
                          "Approve & send invite",
                          "Approuver et envoyer l'invitation",
                        )}
                  </button>
                </div>
              </>
            )}

            {detail.status === "PENDING" && rejecting && (
              <form onSubmit={reject} className="space-y-4">
                <Field
                  label={t(
                    "Reason (internal, not shown to the applicant)",
                    "Motif (interne, non montré au demandeur)",
                  )}
                >
                  <textarea
                    className={inputClass}
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t(
                      "e.g. outside our service area",
                      "ex. hors de notre zone de service",
                    )}
                  />
                </Field>

                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300"
                    checked={notify}
                    onChange={(e) => setNotify(e.target.checked)}
                  />
                  {t(
                    'Email the applicant a polite "not approved" note',
                    "Envoyer au demandeur un e-mail poli de refus",
                  )}
                </label>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRejecting(false)}
                    className={secondaryButton}
                    disabled={saving}
                  >
                    {t("Back", "Retour")}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className={`${buttonClass} bg-red-600 hover:bg-red-700`}
                  >
                    {saving
                      ? t("Rejecting...", "Refus...")
                      : t("Reject request", "Refuser la demande")}
                  </button>
                </div>
              </form>
            )}

            {detail.status !== "PENDING" && (
              <div className="space-y-1 text-sm text-slate-600">
                <p>
                  {detail.status === "APPROVED"
                    ? t("Approved", "Approuvée")
                    : t("Rejected", "Refusée")}{" "}
                  {t("by", "par")} {detail.reviewedBy?.name || "—"}
                  {detail.reviewedAt
                    ? t(
                        ` on ${formatDate(detail.reviewedAt)}`,
                        ` le ${formatDate(detail.reviewedAt)}`,
                      )
                    : ""}
                  .
                </p>
                {detail.customer && (
                  <p>
                    {t("Customer:", "Client :")}{" "}
                    <Link
                      href={`${customerBasePath}/${detail.customer.id}`}
                      className="text-blue-600 hover:underline"
                    >
                      {detail.customer.name} ({detail.customer.customerNumber})
                    </Link>
                  </p>
                )}
                {detail.rejectReason && (
                  <p>
                    {t("Reason:", "Motif :")} {detail.rejectReason}
                  </p>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
