"use client";

import api from "@/lib/axios";
import {
  ConfirmDialog,
  Meta,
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
import { Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CARGO_MODES,
  RECORD_STATUS_OPTIONS,
  RecordStatusBadge,
  SHIPMENT_BASE_PATH,
  SHIPMENT_STATUS_OPTIONS,
  Shipment,
  ShipmentStatusBadge,
  TERMINAL_STATUSES,
  isOverdue,
  weightText,
} from "./shipment.shared";

export default function ShipmentList() {
  const searchParams = useSearchParams();

  // List (paginated)
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") ?? "");
  const [recordFilter, setRecordFilter] = useState(searchParams.get("recordStatus") ?? "");
  const [modeFilter, setModeFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(searchParams.get("overdue") === "true");

  // Row actions
  const [processingId, setProcessingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Shipment | null>(null);

  // ==========================================================
  // LOADER
  // ==========================================================

  const loadShipments = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/shipments", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          status: statusFilter || undefined,
          recordStatus: recordFilter || undefined,
          cargoMode: modeFilter || undefined,
          from: fromDate || undefined,
          to: toDate || undefined,
          overdue: overdueOnly ? "true" : undefined,
        },
      });

      const nextMeta = unwrapMeta(res, page, limit);
      const list = unwrapList(res);

      // current page became empty -> go to the last page
      if (list.length === 0 && page > 1 && nextMeta.total > 0) {
        setPage(Math.max(1, Math.ceil(nextMeta.total / limit)));
        return;
      }

      setShipments(list);
      setMeta(nextMeta);
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to load shipments"));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, recordFilter, modeFilter, fromDate, toDate, overdueOnly]);

  useEffect(() => {
    void loadShipments();
  }, [loadShipments]);

  // ==========================================================
  // ACTIONS
  // ==========================================================

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setProcessingId(deleteTarget.id);

    try {
      await api.delete(`/api/v1/shipments/${deleteTarget.id}`);
      toast.success("Draft shipment deleted");
      setDeleteTarget(null);
      await loadShipments();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to delete shipment"));
      setDeleteTarget(null);
    } finally {
      setProcessingId("");
    }
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setRecordFilter("");
    setModeFilter("");
    setFromDate("");
    setToDate("");
    setOverdueOnly(false);
    setPage(1);
  };

  const canEdit = (s: Shipment) =>
    s.recordStatus !== "CANCELLED" && !TERMINAL_STATUSES.includes(s.status);

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          eyebrow="Cargo"
          title="Shipments"
          subtitle="Book cargo, follow its status and manage deliveries."
          actions={
            <>
              <button
                type="button"
                onClick={() => void loadShipments()}
                disabled={loading}
                className={secondaryButton}
              >
                <RefreshCw size={16} />
                {loading ? "Refreshing..." : "Refresh"}
              </button>

              <Link href={`${SHIPMENT_BASE_PATH}/create`} className={buttonClass}>
                <Plus size={16} />
                New Shipment
              </Link>
            </>
          }
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">All Shipments</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {meta.total.toLocaleString()} records
                </p>
              </div>

              <button type="button" className="text-sm font-medium text-blue-600 hover:underline" onClick={resetFilters}>
                Clear filters
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                className={`${inputClass} mt-0`}
                placeholder="Tracking no., name, phone, city..."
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
                <option value="">All tracking statuses</option>
                {SHIPMENT_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s.replaceAll("_", " ")}
                  </option>
                ))}
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={recordFilter}
                onChange={(e) => {
                  setRecordFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All booking states</option>
                {RECORD_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={modeFilter}
                onChange={(e) => {
                  setModeFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All cargo modes</option>
                {CARGO_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <input
                className={`${inputClass} mt-0`}
                type="date"
                value={fromDate}
                title="Booked from"
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
              />

              <input
                className={`${inputClass} mt-0`}
                type="date"
                value={toDate}
                title="Booked to"
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
              />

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

          <div
            className={`overflow-x-auto transition-opacity ${
              loading ? "opacity-50" : ""
            }`}
          >
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                  <th className="px-3 py-3">Tracking</th>
                  <th className="px-3 py-3">Sender → Receiver</th>
                  <th className="px-3 py-3">Route</th>
                  <th className="px-3 py-3">Service</th>
                  <th className="px-3 py-3">Cargo</th>
                  <th className="px-3 py-3">Expected</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {shipments.map((shipment) => (
                  <tr key={shipment.id} className="hover:bg-slate-50">
                    <td className="px-3 py-4">
                      <Link
                        href={`${SHIPMENT_BASE_PATH}/${shipment.id}`}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        {shipment.trackingNumber}
                      </Link>
                      <p className="mt-1">
                        <RecordStatusBadge value={shipment.recordStatus} />
                      </p>
                    </td>
                    <td className="px-3 py-4">
                      <p className="font-medium text-slate-800">{shipment.sender?.name}</p>
                      <p className="text-xs text-slate-500">→ {shipment.receiver?.name}</p>
                    </td>
                    <td className="px-3 py-4 text-slate-700">
                      {shipment.originCity} → {shipment.destinationCity}
                    </td>
                    <td className="px-3 py-4">
                      <p className="text-slate-800">{shipment.serviceType?.name || "—"}</p>
                      <p className="text-xs text-slate-500">{shipment.cargoMode}</p>
                    </td>
                    <td className="px-3 py-4">
                      <p className="text-slate-800">
                        {shipment.packageCount} pkg · {weightText(shipment.totalWeight)}
                      </p>
                    </td>
                    <td className="px-3 py-4">
                      <p className={isOverdue(shipment) ? "font-semibold text-red-600" : "text-slate-700"}>
                        {formatDate(shipment.expectedDeliveryDate)}
                      </p>
                      {isOverdue(shipment) && (
                        <p className="text-xs font-semibold text-red-600">Overdue</p>
                      )}
                    </td>
                    <td className="px-3 py-4">
                      <ShipmentStatusBadge value={shipment.status} />
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link
                          href={`${SHIPMENT_BASE_PATH}/${shipment.id}`}
                          className={`${smallButton} bg-slate-100 text-slate-700 hover:bg-slate-200`}
                        >
                          View
                        </Link>

                        {canEdit(shipment) && (
                          <Link
                            href={`${SHIPMENT_BASE_PATH}/${shipment.id}/edit`}
                            className={`${smallButton} bg-blue-50 text-blue-700 hover:bg-blue-100`}
                          >
                            Edit
                          </Link>
                        )}

                        {shipment.recordStatus === "DRAFT" && (
                          <button
                            type="button"
                            disabled={processingId === shipment.id}
                            onClick={() => setDeleteTarget(shipment)}
                            className={`${smallButton} bg-red-50 text-red-700 hover:bg-red-100`}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && shipments.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      No shipments found.
                    </td>
                  </tr>
                )}

                {loading && shipments.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      Loading shipments...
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
          title={`Delete ${deleteTarget.trackingNumber}`}
          message="Delete this draft shipment and its packages? This cannot be undone. Only drafts can be deleted - cancel booked shipments instead."
          loading={processingId === deleteTarget.id}
          onConfirm={() => void confirmDelete()}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
