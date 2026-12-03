"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  Field,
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
  smallButton,
  unwrapList,
  unwrapMeta,
  useDebounce,
} from "@/components/shared/crud-ui";
import {
  SHIPMENT_BASE_PATH,
  formatDateTime,
  moneyText,
} from "@/components/shipment/shipment.shared";
import { CreditCard, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  INVOICE_BASE_PATH,
  PAYMENT_BASE_PATH,
  PAYMENT_METHODS,
  PAYMENT_STATUS_OPTIONS,
  Payment,
  PaymentStatusBadge,
  methodLabel,
} from "./billing.shared";
import { useLang } from "../Homepages/LanguageProvider";
import PaymentForm from "./PaymentForm";

export default function PaymentList() {
  const { t } = useLang();
  const [formKey, setFormKey] = useState(0);
  const paymentBasePath = useDashboardPath(PAYMENT_BASE_PATH);
  const invoiceBasePath = useDashboardPath(INVOICE_BASE_PATH);
  const shipmentBasePath = useDashboardPath(SHIPMENT_BASE_PATH);

  const searchParams = useSearchParams();
  const [invoiceFilter, setInvoiceFilter] = useState(
    searchParams.get("invoiceId") ?? "",
  );

  // List (paginated)
  const [payments, setPayments] = useState<Payment[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [totalReceived, setTotalReceived] = useState<string | number>(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [methodFilter, setMethodFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Reverse
  const [reverseTarget, setReverseTarget] = useState<Payment | null>(null);
  const [reverseReason, setReverseReason] = useState("");
  const [processing, setProcessing] = useState(false);

  const loadPayments = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/payments", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          method: methodFilter || undefined,
          status: statusFilter || undefined,
          invoiceId: invoiceFilter || undefined,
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

      setPayments(list);
      setMeta(nextMeta);
      setTotalReceived(res?.data?.meta?.totalReceived ?? 0);
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to load payments", "Échec du chargement des paiements"),
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [
    page,
    limit,
    debouncedSearch,
    methodFilter,
    statusFilter,
    invoiceFilter,
    fromDate,
    toDate,
    t,
  ]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const submitReverse = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!reverseTarget) return;

    if (reverseReason.trim().length < 3) {
      toast.error(t("Enter a reason", "Saisissez un motif"));
      return;
    }

    setProcessing(true);

    try {
      await api.patch(`/api/v1/payments/${reverseTarget.id}/reverse`, {
        reason: reverseReason.trim(),
      });
      toast.success(t("Payment reversed", "Paiement annulé"));
      setReverseTarget(null);
      await loadPayments();
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to reverse payment", "Échec de l'annulation du paiement"),
        ),
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          icon={<CreditCard size={15} />}
          stat={{
            label: t("Total", "Total"),
            value: meta.total.toLocaleString(),
          }}
          eyebrow={t("Billing", "Facturation")}
          title={t("Payments", "Paiements")}
          subtitle={t(
            "Money received on invoices. A payment is never deleted: if it was recorded by mistake, reverse it.",
            "Sommes reçues sur les factures. Un paiement n'est jamais supprimé : s'il a été enregistré par erreur, annulez-le.",
          )}
          actions={
            <>
              <button
                type="button"
                onClick={() => void loadPayments()}
                disabled={loading}
                className={secondaryButton}
              >
                <RefreshCw size={16} />
                {loading
                  ? t("Refreshing...", "Actualisation...")
                  : t("Refresh", "Actualiser")}
              </button>
            </>
          }
        />

        {/* Create form on top, list below */}
        <PaymentForm
          key={formKey}
          mode="create"
          embedded
          onSuccess={() => {
            setFormKey((prev) => prev + 1);
            void loadPayments();
          }}
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                {t("All Payments", "Tous les paiements")}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {meta.total.toLocaleString()}{" "}
                {t("records · received", "enregistrements · reçu")}{" "}
                <strong>{moneyText(totalReceived)}</strong>{" "}
                {t(
                  "(reversed payments excluded)",
                  "(paiements annulés exclus)",
                )}
                {invoiceFilter && (
                  <>
                    {" "}
                    {t("· one invoice only ·", "· une seule facture ·")}{" "}
                    <button
                      type="button"
                      className="font-medium text-blue-600 hover:underline"
                      onClick={() => {
                        setInvoiceFilter("");
                        setPage(1);
                      }}
                    >
                      {t("Show all", "Tout afficher")}
                    </button>
                  </>
                )}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                className={`${inputClass} mt-0`}
                placeholder={t(
                  "Search payment no., invoice, reference...",
                  "Rechercher n° de paiement, facture, référence...",
                )}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />

              <select
                className={`${inputClass} mt-0`}
                value={methodFilter}
                onChange={(e) => {
                  setMethodFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">
                  {t("All methods", "Toutes les méthodes")}
                </option>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {methodLabel(method)}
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
                <option value="">
                  {t("All statuses", "Tous les statuts")}
                </option>
                {PAYMENT_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-3">
                <input
                  className={`${inputClass} mt-0`}
                  type="date"
                  value={fromDate}
                  title={t("Paid from", "Payé du")}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(1);
                  }}
                />
                <input
                  className={`${inputClass} mt-0`}
                  type="date"
                  value={toDate}
                  title={t("Paid to", "Payé au")}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>
          </div>

          <div
            className={`overflow-x-auto rounded-xl border border-slate-200 transition-opacity ${loading ? "opacity-50" : ""}`}
          >
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Payment", "Paiement")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Invoice", "Facture")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Shipment", "Expédition")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Method", "Méthode")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Amount", "Montant")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Date", "Date")}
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
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-slate-50">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-blue-700">
                        {payment.paymentNumber}
                      </p>
                      <p className="text-xs text-slate-400">
                        {payment.receivedBy?.name}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {payment.invoice ? (
                        <>
                          <Link
                            href={`${invoiceBasePath}/${payment.invoice.id}`}
                            className="font-medium text-slate-800 hover:underline"
                          >
                            {payment.invoice.invoiceNumber}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {payment.invoice.customer?.name}
                          </p>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {payment.shipment ? (
                        <Link
                          href={`${shipmentBasePath}/${payment.shipment.id}`}
                          className="text-slate-700 hover:underline"
                        >
                          {payment.shipment.trackingNumber}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-slate-800">
                        {methodLabel(payment.method)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {payment.reference || ""}
                      </p>
                    </td>
                    <td
                      className={`px-3 py-4 text-right font-semibold ${
                        payment.status === "REVERSED"
                          ? "text-slate-400 line-through"
                          : "text-emerald-700"
                      }`}
                    >
                      {moneyText(payment.amount, payment.invoice?.currency)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {formatDateTime(payment.paymentDate)}
                    </td>
                    <td className="px-4 py-4">
                      <PaymentStatusBadge value={payment.status} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link
                          href={`${paymentBasePath}/${payment.id}/edit`}
                          className={`${smallButton} bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 hover:bg-blue-600 hover:text-white hover:ring-blue-600`}
                        >
                          {t("Edit", "Modifier")}
                        </Link>

                        {payment.status === "COMPLETED" && (
                          <button
                            type="button"
                            onClick={() => {
                              setReverseTarget(payment);
                              setReverseReason("");
                            }}
                            className={`${smallButton} bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100 hover:bg-rose-600 hover:text-white hover:ring-rose-600`}
                          >
                            {t("Reverse", "Annuler le paiement")}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && payments.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      {t("No payments found.", "Aucun paiement trouvé.")}
                    </td>
                  </tr>
                )}

                {loading && payments.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      {t("Loading payments...", "Chargement des paiements...")}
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

      {reverseTarget && (
        <Modal
          title={t(
            `Reverse ${reverseTarget.paymentNumber}`,
            `Annuler ${reverseTarget.paymentNumber}`,
          )}
          onClose={() => setReverseTarget(null)}
        >
          <form onSubmit={submitReverse} className="space-y-4">
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              {t("The payment of", "Le paiement de")}{" "}
              <strong>
                {moneyText(
                  reverseTarget.amount,
                  reverseTarget.invoice?.currency,
                )}
              </strong>{" "}
              {t(
                "is marked as reversed and the balance of invoice",
                "est marqué comme annulé et le solde de la facture",
              )}{" "}
              <strong>{reverseTarget.invoice?.invoiceNumber}</strong>{" "}
              {t(
                "is restored. The record stays for the audit trail.",
                "est rétabli. L'enregistrement est conservé pour la piste d'audit.",
              )}
            </p>

            <Field label={t("Reason *", "Motif *")}>
              <textarea
                className={inputClass}
                rows={3}
                required
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setReverseTarget(null)}
              >
                {t("Back", "Retour")}
              </button>
              <button
                type="submit"
                className={dangerButton}
                disabled={processing}
              >
                {processing
                  ? t("Reversing...", "Annulation...")
                  : t("Reverse Payment", "Annuler le paiement")}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
