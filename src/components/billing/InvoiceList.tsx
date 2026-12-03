"use client";

import api from "@/lib/axios";
import {
  ConfirmDialog,
  Field,
  Meta,
  Modal,
  PageHeader,
  Pagination,
  buttonClass,
  cardClass,
  dangerButton,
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
import { SHIPMENT_BASE_PATH, moneyText } from "@/components/shipment/shipment.shared";
import { Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  INVOICE_BASE_PATH,
  INVOICE_STATUS_OPTIONS,
  Invoice,
  InvoiceStatusBadge,
  PAYMENT_BASE_PATH,
  isInvoiceOverdue,
} from "./billing.shared";

type Totals = { billed: string | number; paid: string | number; outstanding: string | number };

export default function InvoiceList() {
  const searchParams = useSearchParams();
  const [shipmentFilter, setShipmentFilter] = useState(searchParams.get("shipmentId") ?? "");

  // List (paginated)
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [totals, setTotals] = useState<Totals>({ billed: 0, paid: 0, outstanding: 0 });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") ?? "");
  const [overdueOnly, setOverdueOnly] = useState(searchParams.get("overdue") === "true");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Row actions
  const [processingId, setProcessingId] = useState("");
  const [cancelTarget, setCancelTarget] = useState<Invoice | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/invoices", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          status: statusFilter || undefined,
          shipmentId: shipmentFilter || undefined,
          overdue: overdueOnly ? "true" : undefined,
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

      setInvoices(list);
      setMeta(nextMeta);
      setTotals(res?.data?.meta?.totals ?? { billed: 0, paid: 0, outstanding: 0 });
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to load invoices"));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, shipmentFilter, overdueOnly, fromDate, toDate]);

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices]);

  const issueInvoice = async (invoice: Invoice) => {
    if (!window.confirm(`Issue ${invoice.invoiceNumber}? After this it can no longer be edited.`)) return;

    setProcessingId(invoice.id);

    try {
      await api.patch(`/api/v1/invoices/${invoice.id}/issue`);
      toast.success("Invoice issued");
      await loadInvoices();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to issue invoice"));
    } finally {
      setProcessingId("");
    }
  };

  const submitCancel = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!cancelTarget) return;

    if (cancelReason.trim().length < 3) {
      toast.error("Enter a reason");
      return;
    }

    setProcessingId(cancelTarget.id);

    try {
      await api.patch(`/api/v1/invoices/${cancelTarget.id}/cancel`, { reason: cancelReason.trim() });
      toast.success("Invoice cancelled");
      setCancelTarget(null);
      await loadInvoices();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to cancel invoice"));
    } finally {
      setProcessingId("");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setProcessingId(deleteTarget.id);

    try {
      await api.delete(`/api/v1/invoices/${deleteTarget.id}`);
      toast.success("Draft invoice deleted");
      setDeleteTarget(null);
      await loadInvoices();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to delete invoice"));
      setDeleteTarget(null);
    } finally {
      setProcessingId("");
    }
  };

  const cards = [
    { label: "Billed", value: totals.billed, color: "text-slate-900" },
    { label: "Paid", value: totals.paid, color: "text-emerald-600" },
    { label: "Outstanding", value: totals.outstanding, color: "text-red-600" },
  ];

  const createHref = shipmentFilter
    ? `${INVOICE_BASE_PATH}/create?shipmentId=${shipmentFilter}`
    : `${INVOICE_BASE_PATH}/create`;

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          eyebrow="Billing"
          title="Invoices"
          subtitle="Create an invoice from a shipment's charges, issue it and follow its payments."
          actions={
            <>
              <button type="button" onClick={() => void loadInvoices()} disabled={loading} className={secondaryButton}>
                <RefreshCw size={16} />
                {loading ? "Refreshing..." : "Refresh"}
              </button>

              <Link href={createHref} className={buttonClass}>
                <Plus size={16} />
                New Invoice
              </Link>
            </>
          }
        />

        {/* Totals of everything that matches the filters */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {cards.map((card) => (
            <div key={card.label} className={cardClass}>
              <p className="text-xs font-medium text-slate-500 sm:text-sm">{card.label}</p>
              <p className={`mt-2 text-2xl font-bold ${card.color}`}>{moneyText(card.value)}</p>
              <p className="mt-1 text-xs text-slate-400">cancelled invoices not counted</p>
            </div>
          ))}
        </div>

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">All Invoices</h2>
              <p className="mt-1 text-sm text-slate-500">
                {meta.total.toLocaleString()} records
                {shipmentFilter && (
                  <>
                    {" "}
                    · one shipment only ·{" "}
                    <button
                      type="button"
                      className="font-medium text-blue-600 hover:underline"
                      onClick={() => {
                        setShipmentFilter("");
                        setPage(1);
                      }}
                    >
                      Show all
                    </button>
                  </>
                )}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                className={`${inputClass} mt-0`}
                placeholder="Search invoice no., tracking no., customer..."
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
                <option value="">All statuses</option>
                {INVOICE_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-3">
                <input
                  className={`${inputClass} mt-0`}
                  type="date"
                  value={fromDate}
                  title="Issued from"
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(1);
                  }}
                />
                <input
                  className={`${inputClass} mt-0`}
                  type="date"
                  value={toDate}
                  title="Issued to"
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300"
                  checked={overdueOnly}
                  onChange={(e) => {
                    setOverdueOnly(e.target.checked);
                    setPage(1);
                  }}
                />
                Overdue only
              </label>
            </div>
          </div>

          <div className={`overflow-x-auto transition-opacity ${loading ? "opacity-50" : ""}`}>
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                  <th className="px-3 py-3">Invoice</th>
                  <th className="px-3 py-3">Customer / Shipment</th>
                  <th className="px-3 py-3">Issued / Due</th>
                  <th className="px-3 py-3 text-right">Total</th>
                  <th className="px-3 py-3 text-right">Paid</th>
                  <th className="px-3 py-3 text-right">Balance</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-slate-50">
                    <td className="px-3 py-4">
                      <Link href={`${INVOICE_BASE_PATH}/${invoice.id}`} className="font-semibold text-blue-700 hover:underline">
                        {invoice.invoiceNumber}
                      </Link>
                    </td>
                    <td className="px-3 py-4">
                      <p className="font-medium text-slate-800">{invoice.customer?.name}</p>
                      {invoice.shipment && (
                        <Link href={`${SHIPMENT_BASE_PATH}/${invoice.shipment.id}`} className="text-xs text-slate-500 hover:underline">
                          {invoice.shipment.trackingNumber}
                        </Link>
                      )}
                    </td>
                    <td className="px-3 py-4">
                      <p className="text-slate-700">{formatDate(invoice.issueDate)}</p>
                      <p className={`text-xs ${isInvoiceOverdue(invoice) ? "font-semibold text-red-600" : "text-slate-400"}`}>
                        {invoice.dueDate ? `Due ${formatDate(invoice.dueDate)}` : "No due date"}
                        {isInvoiceOverdue(invoice) ? " · overdue" : ""}
                      </p>
                    </td>
                    <td className="px-3 py-4 text-right font-semibold text-slate-800">{moneyText(invoice.total, invoice.currency)}</td>
                    <td className="px-3 py-4 text-right text-emerald-700">{moneyText(invoice.paidAmount)}</td>
                    <td className="px-3 py-4 text-right font-semibold text-slate-800">
                      {invoice.status === "CANCELLED" ? "—" : moneyText(invoice.balance)}
                    </td>
                    <td className="px-3 py-4">
                      <InvoiceStatusBadge value={invoice.status} />
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link
                          href={`${INVOICE_BASE_PATH}/${invoice.id}`}
                          className={`${smallButton} bg-slate-100 text-slate-700 hover:bg-slate-200`}
                        >
                          View
                        </Link>

                        {invoice.status === "DRAFT" && (
                          <>
                            <Link
                              href={`${INVOICE_BASE_PATH}/${invoice.id}/edit`}
                              className={`${smallButton} bg-blue-50 text-blue-700 hover:bg-blue-100`}
                            >
                              Edit
                            </Link>
                            <button
                              type="button"
                              disabled={processingId === invoice.id}
                              onClick={() => void issueInvoice(invoice)}
                              className={`${smallButton} bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}
                            >
                              Issue
                            </button>
                          </>
                        )}

                        {(invoice.status === "ISSUED" || invoice.status === "PARTIALLY_PAID") && (
                          <Link
                            href={`${PAYMENT_BASE_PATH}/create?invoiceId=${invoice.id}`}
                            className={`${smallButton} bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}
                          >
                            Pay
                          </Link>
                        )}

                        {(invoice.status === "DRAFT" || invoice.status === "ISSUED") && (
                          <button
                            type="button"
                            disabled={processingId === invoice.id}
                            onClick={() => {
                              setCancelTarget(invoice);
                              setCancelReason("");
                            }}
                            className={`${smallButton} bg-amber-50 text-amber-700 hover:bg-amber-100`}
                          >
                            Cancel
                          </button>
                        )}

                        {invoice.status === "DRAFT" && (
                          <button
                            type="button"
                            disabled={processingId === invoice.id}
                            onClick={() => setDeleteTarget(invoice)}
                            className={`${smallButton} bg-red-50 text-red-700 hover:bg-red-100`}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && invoices.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      No invoices found.
                    </td>
                  </tr>
                )}

                {loading && invoices.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      Loading invoices...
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

      {cancelTarget && (
        <Modal title={`Cancel ${cancelTarget.invoiceNumber}`} onClose={() => setCancelTarget(null)}>
          <form onSubmit={submitCancel} className="space-y-4">
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              Only a draft or issued invoice without payments can be cancelled. Reverse its payments first if it has any.
              A new invoice can be created for the shipment afterwards.
            </p>

            <Field label="Reason *">
              <textarea className={inputClass} rows={3} required value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className={secondaryButton} onClick={() => setCancelTarget(null)}>
                Back
              </button>
              <button type="submit" className={dangerButton} disabled={processingId === cancelTarget.id}>
                {processingId === cancelTarget.id ? "Cancelling..." : "Cancel Invoice"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete ${deleteTarget.invoiceNumber}`}
          message="Delete this draft invoice? This cannot be undone. Issued invoices are cancelled, not deleted."
          loading={processingId === deleteTarget.id}
          onConfirm={() => void confirmDelete()}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
