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
import {
  SHIPMENT_BASE_PATH,
  ShipmentStatusBadge,
  formatDateTime,
  weightText,
} from "@/components/shipment/shipment.shared";
import { Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  DELIVERY_BASE_PATH,
  DELIVERY_STATUS_OPTIONS,
  Delivery,
  DeliveryStatusBadge,
  Driver,
  Summary,
  emptySummary,
  responsibleText,
} from "./delivery.shared";

const initialResult = {
  outcome: "SUCCESS" as "SUCCESS" | "FAILED",
  recipientName: "",
  failureReason: "",
  signatureUrl: "",
  photoUrl: "",
  latitude: "",
  longitude: "",
  notes: "",
};

export default function DeliveryList() {
  const searchParams = useSearchParams();
  const [shipmentFilter, setShipmentFilter] = useState(searchParams.get("shipmentId") ?? "");

  // List (paginated)
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<Summary>(emptySummary);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") ?? "");
  const [driverFilter, setDriverFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [drivers, setDrivers] = useState<Driver[]>([]);

  // Row actions
  const [expandedId, setExpandedId] = useState("");
  const [details, setDetails] = useState<Record<string, Delivery>>({});
  const [processingId, setProcessingId] = useState("");

  const [resultTarget, setResultTarget] = useState<Delivery | null>(null);
  const [resultForm, setResultForm] = useState(initialResult);
  const [locating, setLocating] = useState(false);

  const [cancelTarget, setCancelTarget] = useState<Delivery | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Delivery | null>(null);

  // ==========================================================
  // LOADERS
  // ==========================================================

  const loadSummary = useCallback(async () => {
    try {
      const res = await api.get("/api/v1/deliveries/summary");
      setSummary(res?.data?.data ?? emptySummary);
    } catch {
      /* cards are optional */
    }
  }, []);

  const loadDeliveries = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/deliveries", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          status: statusFilter || undefined,
          assignedToId: driverFilter || undefined,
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

      setDeliveries(list);
      setMeta(nextMeta);
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to load deliveries"));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, driverFilter, shipmentFilter, fromDate, toDate]);

  useEffect(() => {
    void loadSummary();

    // delivery staff cannot list drivers: the filter simply stays hidden
    api
      .get("/api/v1/deliveries/drivers")
      .then((res) => setDrivers(unwrapList(res)))
      .catch(() => setDrivers([]));
  }, [loadSummary]);

  useEffect(() => {
    void loadDeliveries();
  }, [loadDeliveries]);

  const refreshAll = async () => {
    setDetails({});
    await Promise.all([loadSummary(), loadDeliveries()]);
  };

  // attempts + proof are loaded when a row is opened
  const toggleExpand = async (delivery: Delivery) => {
    if (expandedId === delivery.id) {
      setExpandedId("");
      return;
    }

    setExpandedId(delivery.id);

    if (details[delivery.id]) return;

    try {
      const res = await api.get(`/api/v1/deliveries/${delivery.id}`);
      setDetails((prev) => ({ ...prev, [delivery.id]: res?.data?.data as Delivery }));
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to load delivery details"));
    }
  };

  // ==========================================================
  // ACTIONS
  // ==========================================================

  const startDelivery = async (delivery: Delivery) => {
    if (!window.confirm(`Start ${delivery.deliveryNumber}? The shipment becomes Out for Delivery.`)) {
      return;
    }

    setProcessingId(delivery.id);

    try {
      await api.patch(`/api/v1/deliveries/${delivery.id}/start`);
      toast.success("Delivery is out for delivery");
      await refreshAll();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to start delivery"));
    } finally {
      setProcessingId("");
    }
  };

  const openResult = (delivery: Delivery) => {
    setResultForm({ ...initialResult, recipientName: delivery.shipment?.receiver?.name ?? "" });
    setResultTarget(delivery);
  };

  // GPS is optional and asks the device for permission
  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error("This device does not support location");
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setResultForm((prev) => ({
          ...prev,
          latitude: position.coords.latitude.toFixed(7),
          longitude: position.coords.longitude.toFixed(7),
        }));
        setLocating(false);
      },
      () => {
        toast.error("Location permission was denied or is unavailable");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const submitResult = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!resultTarget) return;

    const success = resultForm.outcome === "SUCCESS";

    if (success && !resultForm.recipientName.trim()) {
      toast.error("Recipient name is required");
      return;
    }

    if (!success && resultForm.failureReason.trim().length < 3) {
      toast.error("Enter the reason the delivery failed");
      return;
    }

    const hasLat = resultForm.latitude.trim() !== "";
    const hasLng = resultForm.longitude.trim() !== "";

    if (hasLat !== hasLng) {
      toast.error("Send both latitude and longitude, or neither");
      return;
    }

    setProcessingId(resultTarget.id);

    try {
      await api.post(`/api/v1/deliveries/${resultTarget.id}/attempts`, {
        status: resultForm.outcome,
        recipientName: resultForm.recipientName.trim() || undefined,
        failureReason: success ? undefined : resultForm.failureReason.trim(),
        signatureUrl: resultForm.signatureUrl.trim() || undefined,
        photoUrl: resultForm.photoUrl.trim() || undefined,
        latitude: hasLat ? Number(resultForm.latitude) : undefined,
        longitude: hasLng ? Number(resultForm.longitude) : undefined,
        notes: resultForm.notes.trim() || undefined,
      });

      toast.success(success ? "Delivery completed" : "Failed attempt recorded");
      setResultTarget(null);
      await refreshAll();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to record the attempt"));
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
      await api.patch(`/api/v1/deliveries/${cancelTarget.id}/cancel`, { reason: cancelReason.trim() });
      toast.success("Delivery cancelled");
      setCancelTarget(null);
      await refreshAll();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to cancel delivery"));
    } finally {
      setProcessingId("");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setProcessingId(deleteTarget.id);

    try {
      await api.delete(`/api/v1/deliveries/${deleteTarget.id}`);
      toast.success("Delivery deleted");
      setDeleteTarget(null);
      await refreshAll();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to delete delivery"));
      setDeleteTarget(null);
    } finally {
      setProcessingId("");
    }
  };

  const summaryCards = [
    { label: "Assigned", key: "ASSIGNED", color: "text-violet-600" },
    { label: "Out for Delivery", key: "OUT_FOR_DELIVERY", color: "text-amber-600" },
    { label: "Failed", key: "FAILED", color: "text-red-600" },
    { label: "Delivered", key: "DELIVERED", color: "text-emerald-600" },
  ];

  const createHref = shipmentFilter
    ? `${DELIVERY_BASE_PATH}/create?shipmentId=${shipmentFilter}`
    : `${DELIVERY_BASE_PATH}/create`;

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          eyebrow="Logistics"
          title="Delivery Management"
          subtitle="Assign deliveries, follow each attempt and keep the proof of delivery."
          actions={
            <>
              <button
                type="button"
                onClick={() => void refreshAll()}
                disabled={loading}
                className={secondaryButton}
              >
                <RefreshCw size={16} />
                {loading ? "Refreshing..." : "Refresh"}
              </button>

              <Link href={createHref} className={buttonClass}>
                <Plus size={16} />
                New Delivery
              </Link>
            </>
          }
        />

        {/* Summary cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {summaryCards.map((card) => (
            <div key={card.key} className={cardClass}>
              <p className="text-xs font-medium text-slate-500 sm:text-sm">{card.label}</p>
              <p className={`mt-2 text-2xl font-bold ${card.color}`}>
                {(summary.byStatus[card.key] ?? 0).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                of {summary.total.toLocaleString()} deliveries
              </p>
            </div>
          ))}
        </div>

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">All Deliveries</h2>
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
                placeholder="Search number, tracking, receiver, driver..."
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
                {DELIVERY_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </select>

              {drivers.length > 0 ? (
                <select
                  className={`${inputClass} mt-0`}
                  value={driverFilter}
                  onChange={(e) => {
                    setDriverFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All drivers</option>
                  {drivers.map((driver) => (
                    <option key={driver.id} value={driver.id}>
                      {driver.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div />
              )}

              <div className="grid grid-cols-2 gap-3">
                <input
                  className={`${inputClass} mt-0`}
                  type="date"
                  value={fromDate}
                  title="Planned from"
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(1);
                  }}
                />
                <input
                  className={`${inputClass} mt-0`}
                  type="date"
                  value={toDate}
                  title="Planned to"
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
                  <th className="px-3 py-3">Delivery</th>
                  <th className="px-3 py-3">Shipment / Receiver</th>
                  <th className="px-3 py-3">Address</th>
                  <th className="px-3 py-3">Driver</th>
                  <th className="px-3 py-3">Planned</th>
                  <th className="px-3 py-3">Attempts</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {deliveries.map((delivery) => {
                  const detail = details[delivery.id];

                  return (
                    <Fragment key={delivery.id}>
                      <tr className="hover:bg-slate-50">
                        <td className="px-3 py-4">
                          <button
                            type="button"
                            className="font-semibold text-blue-700 hover:underline"
                            onClick={() => void toggleExpand(delivery)}
                          >
                            {delivery.deliveryNumber}
                          </button>
                        </td>
                        <td className="px-3 py-4">
                          {delivery.shipment ? (
                            <>
                              <Link
                                href={`${SHIPMENT_BASE_PATH}/${delivery.shipment.id}`}
                                className="font-medium text-slate-800 hover:underline"
                              >
                                {delivery.shipment.trackingNumber}
                              </Link>
                              <p className="text-xs text-slate-500">
                                {delivery.shipment.receiver?.name} · {delivery.shipment.receiver?.phone}
                              </p>
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="max-w-[220px] px-3 py-4 text-slate-700">
                          {delivery.shipment?.deliveryAddress}
                        </td>
                        <td className="px-3 py-4">
                          <p className="text-slate-800">{responsibleText(delivery)}</p>
                          <p className="text-xs text-slate-500">{delivery.vehicle || ""}</p>
                        </td>
                        <td className="px-3 py-4">{formatDate(delivery.plannedDate)}</td>
                        <td className="px-3 py-4 text-slate-700">{delivery._count?.attempts ?? 0}</td>
                        <td className="px-3 py-4">
                          <DeliveryStatusBadge value={delivery.status} />
                        </td>
                        <td className="px-3 py-4">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {(delivery.status === "ASSIGNED" || delivery.status === "FAILED") && (
                              <button
                                type="button"
                                disabled={processingId === delivery.id}
                                onClick={() => void startDelivery(delivery)}
                                className={`${smallButton} bg-amber-50 text-amber-700 hover:bg-amber-100`}
                              >
                                {delivery.status === "FAILED" ? "Retry" : "Start"}
                              </button>
                            )}

                            {delivery.status === "OUT_FOR_DELIVERY" && (
                              <button
                                type="button"
                                disabled={processingId === delivery.id}
                                onClick={() => openResult(delivery)}
                                className={`${smallButton} bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}
                              >
                                Result
                              </button>
                            )}

                            {(delivery.status === "ASSIGNED" || delivery.status === "FAILED") && (
                              <Link
                                href={`${DELIVERY_BASE_PATH}/${delivery.id}/edit`}
                                className={`${smallButton} bg-blue-50 text-blue-700 hover:bg-blue-100`}
                              >
                                Edit
                              </Link>
                            )}

                            {["ASSIGNED", "OUT_FOR_DELIVERY", "FAILED"].includes(delivery.status) && (
                              <button
                                type="button"
                                disabled={processingId === delivery.id}
                                onClick={() => {
                                  setCancelTarget(delivery);
                                  setCancelReason("");
                                }}
                                className={`${smallButton} bg-red-50 text-red-700 hover:bg-red-100`}
                              >
                                Cancel
                              </button>
                            )}

                            {["ASSIGNED", "CANCELLED"].includes(delivery.status) &&
                              (delivery._count?.attempts ?? 0) === 0 && (
                                <button
                                  type="button"
                                  disabled={processingId === delivery.id}
                                  onClick={() => setDeleteTarget(delivery)}
                                  className={`${smallButton} bg-slate-100 text-slate-700 hover:bg-slate-200`}
                                >
                                  Delete
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>

                      {expandedId === delivery.id && (
                        <tr className="bg-slate-50">
                          <td colSpan={8} className="px-4 py-4">
                            <div className="grid gap-4 lg:grid-cols-2">
                              <div className="space-y-1 text-sm text-slate-600">
                                <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Details</p>
                                <p>
                                  Cargo:{" "}
                                  <strong>
                                    {delivery.shipment?.packageCount} pkg ·{" "}
                                    {weightText(delivery.shipment?.totalWeight)}
                                  </strong>
                                </p>
                                <p>
                                  Shipment status:{" "}
                                  {delivery.shipment && <ShipmentStatusBadge value={delivery.shipment.status} />}
                                </p>
                                <p>
                                  Completed: <strong>{formatDateTime(delivery.completedAt)}</strong>
                                </p>
                                <p>
                                  Received by: <strong>{delivery.recipientName || "—"}</strong>
                                </p>
                                {delivery.notes && <p>Notes: {delivery.notes}</p>}
                                {delivery.signatureUrl && (
                                  <p>
                                    <a href={delivery.signatureUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">
                                      View signature
                                    </a>
                                  </p>
                                )}
                                {delivery.photoUrl && (
                                  <p>
                                    <a href={delivery.photoUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">
                                      View photo
                                    </a>
                                  </p>
                                )}
                                {delivery.latitude != null && delivery.longitude != null && (
                                  <p>
                                    <a
                                      href={`https://www.google.com/maps?q=${delivery.latitude},${delivery.longitude}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-blue-600 underline"
                                    >
                                      View delivery location
                                    </a>
                                  </p>
                                )}
                              </div>

                              <div>
                                <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Attempts</p>

                                {!detail ? (
                                  <p className="text-sm text-slate-500">Loading attempts...</p>
                                ) : (detail.attempts?.length ?? 0) === 0 ? (
                                  <p className="text-sm text-slate-500">No attempts yet.</p>
                                ) : (
                                  <ul className="space-y-2 text-sm">
                                    {detail.attempts?.map((attempt) => (
                                      <li key={attempt.id} className="rounded-lg bg-white px-3 py-2">
                                        <p className="flex flex-wrap items-center gap-2">
                                          <strong>#{attempt.attemptNumber}</strong>
                                          <span
                                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                              attempt.status === "SUCCESS"
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-red-50 text-red-700"
                                            }`}
                                          >
                                            {attempt.status}
                                          </span>
                                          <span className="text-xs text-slate-400">
                                            {formatDateTime(attempt.attemptedAt)} · {attempt.attemptedBy?.name}
                                          </span>
                                        </p>
                                        {attempt.failureReason && (
                                          <p className="text-slate-600">Reason: {attempt.failureReason}</p>
                                        )}
                                        {attempt.recipientName && (
                                          <p className="text-slate-600">Received by {attempt.recipientName}</p>
                                        )}
                                        {attempt.notes && <p className="text-xs text-slate-500">{attempt.notes}</p>}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}

                {!loading && deliveries.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      No deliveries found.
                    </td>
                  </tr>
                )}

                {loading && deliveries.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      Loading deliveries...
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

      {/* Record result */}
      {resultTarget && (
        <Modal title={`Result - ${resultTarget.deliveryNumber}`} onClose={() => setResultTarget(null)}>
          <form onSubmit={submitResult} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {(["SUCCESS", "FAILED"] as const).map((outcome) => (
                <button
                  key={outcome}
                  type="button"
                  onClick={() => setResultForm((p) => ({ ...p, outcome }))}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                    resultForm.outcome === outcome
                      ? outcome === "SUCCESS"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-red-500 bg-red-50 text-red-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {outcome === "SUCCESS" ? "Delivered" : "Failed attempt"}
                </button>
              ))}
            </div>

            {resultForm.outcome === "SUCCESS" ? (
              <>
                <Field label="Recipient Name *">
                  <input
                    className={inputClass}
                    value={resultForm.recipientName}
                    onChange={(e) => setResultForm((p) => ({ ...p, recipientName: e.target.value }))}
                  />
                </Field>

                <Field label="Signature URL" hint="Link to the signature image (optional).">
                  <input
                    className={inputClass}
                    type="url"
                    placeholder="https://..."
                    value={resultForm.signatureUrl}
                    onChange={(e) => setResultForm((p) => ({ ...p, signatureUrl: e.target.value }))}
                  />
                </Field>

                <Field label="Photo URL" hint="Link to the delivery photo (optional).">
                  <input
                    className={inputClass}
                    type="url"
                    placeholder="https://..."
                    value={resultForm.photoUrl}
                    onChange={(e) => setResultForm((p) => ({ ...p, photoUrl: e.target.value }))}
                  />
                </Field>

                <div className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-700">GPS location (optional)</p>
                    <button type="button" className={secondaryButton} disabled={locating} onClick={useMyLocation}>
                      {locating ? "Locating..." : "Use my location"}
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    The browser asks for permission. Only record the location with the customer&apos;s privacy approval.
                  </p>

                  {(resultForm.latitude || resultForm.longitude) && (
                    <div className="mt-2 flex items-center justify-between text-sm text-slate-600">
                      <span>
                        {resultForm.latitude}, {resultForm.longitude}
                      </span>
                      <button
                        type="button"
                        className="text-xs font-semibold text-red-600 hover:underline"
                        onClick={() => setResultForm((p) => ({ ...p, latitude: "", longitude: "" }))}
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Field label="Reason *">
                <textarea
                  className={inputClass}
                  rows={3}
                  placeholder="e.g. Receiver not at home"
                  value={resultForm.failureReason}
                  onChange={(e) => setResultForm((p) => ({ ...p, failureReason: e.target.value }))}
                />
              </Field>
            )}

            <Field label="Notes">
              <textarea
                className={inputClass}
                rows={2}
                value={resultForm.notes}
                onChange={(e) => setResultForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className={secondaryButton} onClick={() => setResultTarget(null)}>
                Back
              </button>
              <button type="submit" className={buttonClass} disabled={processingId === resultTarget.id}>
                {processingId === resultTarget.id ? "Saving..." : "Save Result"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Cancel */}
      {cancelTarget && (
        <Modal title={`Cancel ${cancelTarget.deliveryNumber}`} onClose={() => setCancelTarget(null)}>
          <form onSubmit={submitCancel} className="space-y-4">
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              The shipment status is not changed; a staff-only note is added to its history.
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
              <button type="submit" className={dangerButton} disabled={processingId === cancelTarget.id}>
                {processingId === cancelTarget.id ? "Cancelling..." : "Cancel Delivery"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete ${deleteTarget.deliveryNumber}`}
          message="Delete this delivery? This cannot be undone. Only a delivery that was never attempted can be deleted."
          loading={processingId === deleteTarget.id}
          onConfirm={() => void confirmDelete()}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
