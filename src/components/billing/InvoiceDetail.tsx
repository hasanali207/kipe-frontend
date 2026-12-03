"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  useConfirm,
  Field,
  Modal,
  PageHeader,
  buttonClass,
  cardClass,
  dangerButton,
  errorMessage,
  formatDate,
  inputClass,
  secondaryButton,
} from "@/components/shared/crud-ui";
import {
  SHIPMENT_BASE_PATH,
  formatDateTime,
  moneyText,
} from "@/components/shipment/shipment.shared";
import { ArrowLeft, Printer, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  ChargeTypeBadge,
  INVOICE_BASE_PATH,
  Invoice,
  InvoiceStatusBadge,
  PAYMENT_BASE_PATH,
  PaymentStatusBadge,
  isInvoiceOverdue,
  methodLabel,
} from "./billing.shared";
import { useLang } from "../Homepages/LanguageProvider";

export default function InvoiceDetail() {
  const { t } = useLang();
  const invoiceBasePath = useDashboardPath(INVOICE_BASE_PATH);
  const paymentBasePath = useDashboardPath(PAYMENT_BASE_PATH);
  const shipmentBasePath = useDashboardPath(SHIPMENT_BASE_PATH);
  const { confirm, confirmDialog } = useConfirm();

  const params = useParams<{ id: string }>();
  const id = String(params?.id ?? "");

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get(`/api/v1/invoices/${id}`);
      setInvoice(res?.data?.data as Invoice);
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to load invoice", "Échec du chargement de la facture")),
      );
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    if (id) void load();
  }, [id, load]);

  const issue = async () => {
    if (
      !(await confirm(
        t(
          "Issue this invoice? After this it can no longer be edited.",
          "Émettre cette facture ? Elle ne pourra plus être modifiée ensuite.",
        ),
      ))
    )
      return;

    setBusy(true);

    try {
      await api.patch(`/api/v1/invoices/${id}/issue`);
      toast.success(t("Invoice issued", "Facture émise"));
      await load();
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to issue invoice", "Échec de l'émission de la facture")),
      );
    } finally {
      setBusy(false);
    }
  };

  const submitCancel = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (cancelReason.trim().length < 3) {
      toast.error(t("Enter a reason", "Saisissez un motif"));
      return;
    }

    setBusy(true);

    try {
      await api.patch(`/api/v1/invoices/${id}/cancel`, { reason: cancelReason.trim() });
      toast.success(t("Invoice cancelled", "Facture annulée"));
      setCancelOpen(false);
      setCancelReason("");
      await load();
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to cancel invoice", "Échec de l'annulation de la facture")),
      );
    } finally {
      setBusy(false);
    }
  };

  const inv = invoice;
  const payable = inv?.status === "ISSUED" || inv?.status === "PARTIALLY_PAID";

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="print:hidden">
          <PageHeader
            eyebrow={t("Billing", "Facturation")}
            title={inv ? inv.invoiceNumber : t("Invoice", "Facture")}
            subtitle={
              inv
                ? t(
                    `Shipment ${inv.shipment?.trackingNumber ?? ""}`,
                    `Expédition ${inv.shipment?.trackingNumber ?? ""}`,
                  )
                : ""
            }
            actions={
              <>
                <Link href={invoiceBasePath} className={secondaryButton}>
                  <ArrowLeft size={16} />
                  {t("Back", "Retour")}
                </Link>
                <button
                  type="button"
                  className={secondaryButton}
                  disabled={loading}
                  onClick={() => void load()}
                >
                  <RefreshCw size={16} />
                  {t("Refresh", "Actualiser")}
                </button>
                <button type="button" className={secondaryButton} onClick={() => window.print()}>
                  <Printer size={16} />
                  {t("Print", "Imprimer")}
                </button>
              </>
            }
          />
        </div>

        {loading && !inv && (
          <div className={`${cardClass} text-sm text-slate-500`}>
            {t("Loading invoice...", "Chargement de la facture...")}
          </div>
        )}

        {inv && (
          <>
            {/* Status + actions */}
            <div
              className={`${cardClass} flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between print:hidden`}
            >
              <div className="flex flex-wrap items-center gap-3">
                <InvoiceStatusBadge value={inv.status} />
                {isInvoiceOverdue(inv) && (
                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
                    {t("Overdue", "En retard")}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {inv.status === "DRAFT" && (
                  <>
                    <Link href={`${invoiceBasePath}/${inv.id}/edit`} className={secondaryButton}>
                      {t("Edit", "Modifier")}
                    </Link>
                    <button
                      type="button"
                      className={buttonClass}
                      disabled={busy}
                      onClick={() => void issue()}
                    >
                      {t("Issue Invoice", "Émettre la facture")}
                    </button>
                  </>
                )}

                {payable && (
                  <Link
                    href={`${paymentBasePath}/create?invoiceId=${inv.id}`}
                    className={buttonClass}
                  >
                    {t("Record Payment", "Enregistrer un paiement")}
                  </Link>
                )}

                {(inv.status === "DRAFT" || inv.status === "ISSUED") && (
                  <button
                    type="button"
                    className={dangerButton}
                    disabled={busy}
                    onClick={() => setCancelOpen(true)}
                  >
                    {t("Cancel", "Annuler")}
                  </button>
                )}
              </div>
            </div>

            {/* The invoice itself */}
            <div className={`${cardClass} space-y-6 print:border-0 print:shadow-none`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">{t("INVOICE", "FACTURE")}</h2>
                  <p className="mt-1 text-lg font-semibold text-blue-700">{inv.invoiceNumber}</p>
                </div>
                <div className="text-sm text-slate-600 sm:text-right">
                  <p>
                    {t("Issued:", "Émise le :")} <strong>{formatDate(inv.issueDate)}</strong>
                  </p>
                  <p>
                    {t("Due:", "Échéance :")}{" "}
                    <strong>{inv.dueDate ? formatDate(inv.dueDate) : "—"}</strong>
                  </p>
                  <p>
                    {t("Shipment:", "Expédition :")}{" "}
                    {inv.shipment ? (
                      <Link
                        href={`${shipmentBasePath}/${inv.shipment.id}`}
                        className="font-semibold text-blue-700 hover:underline print:text-slate-900"
                      >
                        {inv.shipment.trackingNumber}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 text-sm print:bg-white print:p-0">
                <p className="text-xs font-semibold uppercase text-slate-400">
                  {t("Bill to", "Facturer à")}
                </p>
                <p className="mt-1 text-base font-semibold text-slate-900">{inv.customer?.name}</p>
                <p className="text-slate-600">
                  {inv.customer?.customerNumber} · {inv.customer?.phone}
                  {inv.customer?.email ? ` · ${inv.customer.email}` : ""}
                </p>
                {inv.customer?.address && <p className="text-slate-600">{inv.customer.address}</p>}
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500 print:bg-white">
                      <th className="whitespace-nowrap px-4 py-3.5">{t("Item", "Article")}</th>
                      <th className="whitespace-nowrap px-4 py-3.5 text-right">
                        {t("Qty", "Qté")}
                      </th>
                      <th className="whitespace-nowrap px-4 py-3.5 text-right">
                        {t("Unit price", "Prix unitaire")}
                      </th>
                      <th className="whitespace-nowrap px-4 py-3.5 text-right">
                        {t("Amount", "Montant")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inv.items?.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3">
                          <ChargeTypeBadge value={item.type} />
                          <span className="ml-2 text-slate-700">{item.description}</span>
                        </td>
                        <td className="px-4 py-3 text-right">{item.quantity}</td>
                        <td className="px-4 py-3 text-right">{moneyText(item.unitPrice)}</td>
                        <td className="px-4 py-3 text-right font-medium">
                          {moneyText(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="ml-auto w-full max-w-xs space-y-1 text-sm">
                <p className="flex justify-between text-slate-600">
                  <span>{t("Subtotal", "Sous-total")}</span>
                  <span>{moneyText(inv.subtotal, inv.currency)}</span>
                </p>
                <p className="flex justify-between text-slate-600">
                  <span>{t("Discount", "Remise")}</span>
                  <span>- {moneyText(inv.discount)}</span>
                </p>
                <p className="flex justify-between text-slate-600">
                  <span>{t("Tax", "Taxe")}</span>
                  <span>+ {moneyText(inv.tax)}</span>
                </p>
                <p className="flex justify-between border-t border-slate-200 pt-1 text-base font-bold text-slate-900">
                  <span>{t("Total", "Total")}</span>
                  <span>{moneyText(inv.total, inv.currency)}</span>
                </p>
                <p className="flex justify-between text-emerald-700">
                  <span>{t("Paid", "Payé")}</span>
                  <span>{moneyText(inv.paidAmount)}</span>
                </p>
                <p className="flex justify-between text-base font-bold text-red-600">
                  <span>{t("Balance due", "Solde dû")}</span>
                  <span>
                    {inv.status === "CANCELLED" ? "—" : moneyText(inv.balance, inv.currency)}
                  </span>
                </p>
              </div>

              {inv.notes && (
                <p className="text-sm text-slate-500">
                  {t("Notes:", "Notes :")} {inv.notes}
                </p>
              )}
            </div>

            {/* Payments */}
            <div className={`${cardClass} print:hidden`}>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                {t("Payments", "Paiements")}
              </h2>

              {(inv.payments?.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500">
                  {t("No payments recorded yet.", "Aucun paiement enregistré pour le moment.")}
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="whitespace-nowrap px-4 py-3.5">
                          {t("Payment", "Paiement")}
                        </th>
                        <th className="whitespace-nowrap px-4 py-3.5">{t("Method", "Méthode")}</th>
                        <th className="whitespace-nowrap px-4 py-3.5">{t("Date", "Date")}</th>
                        <th className="whitespace-nowrap px-4 py-3.5 text-right">
                          {t("Amount", "Montant")}
                        </th>
                        <th className="whitespace-nowrap px-4 py-3.5">{t("Status", "Statut")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {inv.payments?.map((payment) => (
                        <tr key={payment.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-blue-700">{payment.paymentNumber}</p>
                            <p className="text-xs text-slate-400">{payment.receivedBy?.name}</p>
                          </td>
                          <td className="px-4 py-3">
                            {methodLabel(payment.method)}
                            {payment.reference ? (
                              <span className="text-xs text-slate-500"> · {payment.reference}</span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {formatDateTime(payment.paymentDate)}
                          </td>
                          <td
                            className={`px-3 py-3 text-right font-semibold ${
                              payment.status === "REVERSED"
                                ? "text-slate-400 line-through"
                                : "text-emerald-700"
                            }`}
                          >
                            {moneyText(payment.amount)}
                          </td>
                          <td className="px-4 py-3">
                            <PaymentStatusBadge value={payment.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {cancelOpen && (
        <Modal
          title={t("Cancel Invoice", "Annuler la facture")}
          onClose={() => setCancelOpen(false)}
        >
          <form onSubmit={submitCancel} className="space-y-4">
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              {t(
                "Only a draft or issued invoice without payments can be cancelled. A new invoice can be created for the shipment afterwards.",
                "Seule une facture brouillon ou émise sans paiement peut être annulée. Une nouvelle facture pourra ensuite être créée pour l'expédition.",
              )}
            </p>

            <Field label={t("Reason *", "Motif *")}>
              <textarea
                className={inputClass}
                rows={3}
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setCancelOpen(false)}
              >
                {t("Back", "Retour")}
              </button>
              <button type="submit" className={dangerButton} disabled={busy}>
                {busy
                  ? t("Cancelling...", "Annulation...")
                  : t("Cancel Invoice", "Annuler la facture")}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {confirmDialog}
    </div>
  );
}
