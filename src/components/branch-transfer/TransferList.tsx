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
  emptyMeta,
  errorMessage,
  inputClass,
  secondaryButton,
  smallButton,
  unwrapList,
  unwrapMeta,
  useDebounce,
} from "@/components/shared/crud-ui";
import { SHIPMENT_BASE_PATH, formatDateTime, weightText } from "@/components/shipment/shipment.shared";
import useBranchOptions from "@/components/warehouse-location/useBranchOptions";
import { Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  TRANSFER_BASE_PATH,
  TRANSFER_STATUS_OPTIONS,
  Transfer,
  TransferStatusBadge,
} from "./transfer.shared";

export default function TransferList() {
  const searchParams = useSearchParams();
  const [shipmentFilter, setShipmentFilter] = useState(searchParams.get("shipmentId") ?? "");

  // List (paginated)
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") ?? "");
  const [fromBranchFilter, setFromBranchFilter] = useState("");
  const [toBranchFilter, setToBranchFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const { branches } = useBranchOptions();

  // Row actions
  const [expandedId, setExpandedId] = useState("");
  const [processingId, setProcessingId] = useState("");
  const [receiveTarget, setReceiveTarget] = useState<Transfer | null>(null);
  const [receiveNote, setReceiveNote] = useState("");
  const [cancelTarget, setCancelTarget] = useState<Transfer | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Transfer | null>(null);

  // ==========================================================
  // LOADER
  // ==========================================================

  const loadTransfers = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/transfers", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          status: statusFilter || undefined,
          fromBranchId: fromBranchFilter || undefined,
          toBranchId: toBranchFilter || undefined,
          shipmentId: shipmentFilter || undefined,
          from: fromDate || undefined,
          to: toDate || undefined,
        },
      });

      const nextMeta = unwrapMeta(res, page, limit);
      const list = unwrapList(res);

      // current page became empty -> go to the last page
      if (list.length === 0 && page > 1 && nextMeta.total > 0) {
        setPage(Math.max(1, Math.ceil(nextMeta.total / limit)));
        return;
      }

      setTransfers(list);
      setMeta(nextMeta);
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to load transfers"));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, fromBranchFilter, toBranchFilter, shipmentFilter, fromDate, toDate]);

  useEffect(() => {
    void loadTransfers();
  }, [loadTransfers]);

  // ==========================================================
  // ACTIONS
  // ==========================================================

  const submitReceive = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!receiveTarget) return;

    setProcessingId(receiveTarget.id);

    try {
      await api.patch(`/api/v1/transfers/${receiveTarget.id}/receive`, {
        notes: receiveNote.trim() || undefined,
      });
      toast.success("Shipment received");
      setReceiveTarget(null);
      await loadTransfers();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to receive shipment"));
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
      await api.patch(`/api/v1/transfers/${cancelTarget.id}/cancel`, {
        reason: cancelReason.trim(),
      });
      toast.success("Transfer cancelled");
      setCancelTarget(null);
      await loadTransfers();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to cancel transfer"));
    } finally {
      setProcessingId("");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setProcessingId(deleteTarget.id);

    try {
      await api.delete(`/api/v1/transfers/${deleteTarget.id}`);
      toast.success("Transfer deleted");
      setDeleteTarget(null);
      await loadTransfers();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to delete transfer"));
      setDeleteTarget(null);
    } finally {
      setProcessingId("");
    }
  };

  const createHref = shipmentFilter
    ? `${TRANSFER_BASE_PATH}/create?shipmentId=${shipmentFilter}`
    : `${TRANSFER_BASE_PATH}/create`;

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          eyebrow="Operations"
          title="Branch Transfers"
          subtitle="Send shipments between branches and hubs, and confirm when they arrive."
          actions={
            <>
              <button
                type="button"
                onClick={() => void loadTransfers()}
                disabled={loading}
                className={secondaryButton}
              >
                <RefreshCw size={16} />
                {loading ? "Refreshing..." : "Refresh"}
              </button>

              <Link href={createHref} className={buttonClass}>
                <Plus size={16} />
                New Transfer
              </Link>
            </>
          }
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">All Transfers</h2>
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

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input
                className={`${inputClass} mt-0`}
                placeholder="Search tracking number, reference, branch..."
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
                {TRANSFER_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status === "DISPATCHED" ? "ON THE WAY" : status}
                  </option>
                ))}
              </select>

              <div />

              <select
                className={`${inputClass} mt-0`}
                value={fromBranchFilter}
                onChange={(e) => {
                  setFromBranchFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Sent from any branch</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} ({branch.code})
                  </option>
                ))}
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={toBranchFilter}
                onChange={(e) => {
                  setToBranchFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Sent to any branch</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} ({branch.code})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-3">
                <input
                  className={`${inputClass} mt-0`}
                  type="date"
                  value={fromDate}
                  title="Dispatched from"
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(1);
                  }}
                />
                <input
                  className={`${inputClass} mt-0`}
                  type="date"
                  value={toDate}
                  title="Dispatched to"
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>
          </div>

          <div
            className={`overflow-x-auto transition-opacity ${
              loading ? "opacity-50" : ""
            }`}
          >
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                  <th className="px-3 py-3">Dispatched</th>
                  <th className="px-3 py-3">Shipment</th>
                  <th className="px-3 py-3">From → To</th>
                  <th className="px-3 py-3">Reference</th>
                  <th className="px-3 py-3">Cargo</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {transfers.map((transfer) => (
                  <Fragment key={transfer.id}>
                    <tr className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-3 py-4">
                        <button
                          type="button"
                          className="text-left text-slate-700 hover:underline"
                          onClick={() =>
                            setExpandedId((prev) => (prev === transfer.id ? "" : transfer.id))
                          }
                        >
                          {formatDateTime(transfer.dispatchedAt)}
                        </button>
                        <p className="text-xs text-slate-400">by {transfer.dispatchedBy?.name || "—"}</p>
                      </td>
                      <td className="px-3 py-4">
                        {transfer.shipment ? (
                          <Link
                            href={`${SHIPMENT_BASE_PATH}/${transfer.shipment.id}`}
                            className="font-semibold text-blue-700 hover:underline"
                          >
                            {transfer.shipment.trackingNumber}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-3 py-4">
                        <p className="font-medium text-slate-800">{transfer.fromBranch?.name}</p>
                        <p className="text-xs text-slate-500">→ {transfer.toBranch?.name}</p>
                      </td>
                      <td className="px-3 py-4 text-slate-700">{transfer.reference || "—"}</td>
                      <td className="px-3 py-4 text-slate-700">
                        {transfer.shipment
                          ? `${transfer.shipment.packageCount} pkg · ${weightText(transfer.shipment.totalWeight)}`
                          : "—"}
                      </td>
                      <td className="px-3 py-4">
                        <TransferStatusBadge value={transfer.status} />
                        {transfer.receivedAt && (
                          <p className="mt-1 text-xs text-slate-400">{formatDateTime(transfer.receivedAt)}</p>
                        )}
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {transfer.status === "DISPATCHED" && (
                            <>
                              <button
                                type="button"
                                disabled={processingId === transfer.id}
                                onClick={() => {
                                  setReceiveTarget(transfer);
                                  setReceiveNote("");
                                }}
                                className={`${smallButton} bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}
                              >
                                Receive
                              </button>

                              <Link
                                href={`${TRANSFER_BASE_PATH}/${transfer.id}/edit`}
                                className={`${smallButton} bg-blue-50 text-blue-700 hover:bg-blue-100`}
                              >
                                Edit
                              </Link>

                              <button
                                type="button"
                                disabled={processingId === transfer.id}
                                onClick={() => {
                                  setCancelTarget(transfer);
                                  setCancelReason("");
                                }}
                                className={`${smallButton} bg-amber-50 text-amber-700 hover:bg-amber-100`}
                              >
                                Cancel
                              </button>
                            </>
                          )}

                          {transfer.status === "CANCELLED" && (
                            <button
                              type="button"
                              disabled={processingId === transfer.id}
                              onClick={() => setDeleteTarget(transfer)}
                              className={`${smallButton} bg-red-50 text-red-700 hover:bg-red-100`}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>

                    {expandedId === transfer.id && (
                      <tr className="bg-slate-50">
                        <td colSpan={7} className="px-4 py-4">
                          <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
                            <p>
                              Notes: <strong>{transfer.notes || "—"}</strong>
                            </p>
                            <p>
                              Received by: <strong>{transfer.receivedBy?.name || "—"}</strong>
                            </p>
                            <p>
                              Received at: <strong>{formatDateTime(transfer.receivedAt)}</strong>
                            </p>
                            <p>
                              Shipment route:{" "}
                              <strong>
                                {transfer.shipment?.originCity} → {transfer.shipment?.destinationCity}
                              </strong>
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}

                {!loading && transfers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      No transfers found.
                    </td>
                  </tr>
                )}

                {loading && transfers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      Loading transfers...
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

      {/* Receive */}
      {receiveTarget && (
        <Modal
          title={`Receive ${receiveTarget.shipment?.trackingNumber ?? ""}`}
          onClose={() => setReceiveTarget(null)}
        >
          <form onSubmit={submitReceive} className="space-y-4">
            <p className="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">
              Confirms the shipment arrived at <strong>{receiveTarget.toBranch?.name}</strong>. If this
              is its destination branch the status becomes Arrived at Destination, otherwise In Transit.
            </p>

            <Field label="Note">
              <textarea
                className={inputClass}
                rows={3}
                value={receiveNote}
                placeholder="e.g. 2 cartons, all in good condition"
                onChange={(e) => setReceiveNote(e.target.value)}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className={secondaryButton} onClick={() => setReceiveTarget(null)}>
                Back
              </button>
              <button type="submit" className={buttonClass} disabled={processingId === receiveTarget.id}>
                {processingId === receiveTarget.id ? "Saving..." : "Confirm Receipt"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Cancel */}
      {cancelTarget && (
        <Modal
          title={`Cancel transfer ${cancelTarget.shipment?.trackingNumber ?? ""}`}
          onClose={() => setCancelTarget(null)}
        >
          <form onSubmit={submitCancel} className="space-y-4">
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              Use this when a shipment was sent by mistake. The shipment status is not changed; a
              staff-only note is added to its history.
            </p>

            <Field label="Reason *">
              <textarea
                className={inputClass}
                rows={3}
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className={secondaryButton} onClick={() => setCancelTarget(null)}>
                Back
              </button>
              <button
                type="submit"
                disabled={processingId === cancelTarget.id}
                className="inline-flex items-center justify-center rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {processingId === cancelTarget.id ? "Cancelling..." : "Cancel Transfer"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete transfer"
          message="Delete this cancelled transfer? This cannot be undone."
          loading={processingId === deleteTarget.id}
          onConfirm={() => void confirmDelete()}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
