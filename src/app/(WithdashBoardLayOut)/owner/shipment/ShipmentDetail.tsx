"use client";

import {
  buttonClass,
  cardClass,
  dangerButton,
  errorMessage,
  Field,
  formatDate,
  inputClass,
  Modal,
  PageHeader,
  secondaryButton,
} from "@/components/shared/crud-ui";
import {
  formatDateTime,
  isOverdue,
  moneyText,
  RecordStatusBadge,
  Shipment,
  SHIPMENT_BASE_PATH,
  ShipmentStatusBadge,
  TERMINAL_STATUSES,
  UPDATABLE_STATUS_OPTIONS,
  weightText,
} from "@/components/shipment/shipment.shared";
import useBranchOptions from "@/components/warehouse-location/useBranchOptions";
import api from "@/lib/axios";
import { ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

const initialStatusForm = {
  status: "",
  branchId: "",
  location: "",
  notes: "",
  publicNote: "",
  isPublic: true,
};

function Info({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm text-slate-800">{value || "—"}</p>
    </div>
  );
}

export default function ShipmentDetail() {
  const params = useParams<{ id: string }>();
  const id = String(params?.id ?? "");

  const { branches } = useBranchOptions(true);

  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [statusOpen, setStatusOpen] = useState(false);
  const [statusForm, setStatusForm] = useState(initialStatusForm);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get(`/api/v1/shipments/${id}`);
      setShipment(res?.data?.data as Shipment);
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to load shipment"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) void load();
  }, [id, load]);

  // ---------- actions ----------

  const runAction = async (path: string, message: string, success: string) => {
    if (!window.confirm(message)) return;

    setBusy(true);

    try {
      await api.patch(`/api/v1/shipments/${id}/${path}`);
      toast.success(success);
      await load();
    } catch (error: any) {
      toast.error(errorMessage(error, "Action failed"));
    } finally {
      setBusy(false);
    }
  };

  const submitStatus = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!statusForm.status) {
      toast.error("Select a status");
      return;
    }

    setBusy(true);

    try {
      await api.patch(`/api/v1/shipments/${id}/status`, {
        status: statusForm.status,
        branchId: statusForm.branchId || undefined,
        location: statusForm.location.trim() || undefined,
        notes: statusForm.notes.trim() || undefined,
        publicNote: statusForm.publicNote.trim() || undefined,
        isPublic: statusForm.isPublic,
      });

      toast.success("Status updated");
      setStatusOpen(false);
      setStatusForm(initialStatusForm);
      await load();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to update status"));
    } finally {
      setBusy(false);
    }
  };

  const submitCancel = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (cancelReason.trim().length < 3) {
      toast.error("Enter a cancellation reason");
      return;
    }

    setBusy(true);

    try {
      await api.patch(`/api/v1/shipments/${id}/cancel`, {
        reason: cancelReason.trim(),
      });
      toast.success("Shipment cancelled");
      setCancelOpen(false);
      setCancelReason("");
      await load();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to cancel shipment"));
    } finally {
      setBusy(false);
    }
  };

  // ---------- derived ----------

  const s = shipment;
  const finished = s ? TERMINAL_STATUSES.includes(s.status) : false;
  const cancelled = s?.recordStatus === "CANCELLED";
  const open = Boolean(s) && !finished && !cancelled;
  const canUpdateStatus =
    open && (s?.recordStatus === "BOOKED" || s?.recordStatus === "CONFIRMED");

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          eyebrow="Cargo"
          title={s ? s.trackingNumber : "Shipment"}
          subtitle={
            s
              ? `${s.originCity} → ${s.destinationCity} · booked ${formatDate(s.bookingDate)}`
              : ""
          }
          actions={
            <>
              <Link href={SHIPMENT_BASE_PATH} className={secondaryButton}>
                <ArrowLeft size={16} />
                Back
              </Link>
              <button
                type="button"
                className={secondaryButton}
                disabled={loading}
                onClick={() => void load()}
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </>
          }
        />

        {loading && !s && (
          <div className={`${cardClass} text-sm text-slate-500`}>
            Loading shipment...
          </div>
        )}

        {s && (
          <>
            {/* Status + actions */}
            <div
              className={`${cardClass} flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between`}
            >
              <div className="flex flex-wrap items-center gap-3">
                <ShipmentStatusBadge value={s.status} />
                <RecordStatusBadge value={s.recordStatus} />
                {isOverdue(s) && (
                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
                    Overdue
                  </span>
                )}
                <span className="text-sm text-slate-500">
                  Now at:{" "}
                  <strong className="text-slate-700">
                    {s.currentBranch?.name || "—"}
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {s.recordStatus === "DRAFT" && (
                  <button
                    type="button"
                    disabled={busy}
                    className={buttonClass}
                    onClick={() =>
                      void runAction(
                        "book",
                        "Book this shipment? It becomes visible on tracking.",
                        "Shipment booked",
                      )
                    }
                  >
                    Book Shipment
                  </button>
                )}

                {s.recordStatus === "BOOKED" && (
                  <button
                    type="button"
                    disabled={busy}
                    className={secondaryButton}
                    onClick={() =>
                      void runAction(
                        "confirm",
                        "Confirm this booking?",
                        "Shipment confirmed",
                      )
                    }
                  >
                    Confirm
                  </button>
                )}

                {canUpdateStatus && (
                  <button
                    type="button"
                    disabled={busy}
                    className={buttonClass}
                    onClick={() => setStatusOpen(true)}
                  >
                    Update Status
                  </button>
                )}

                {canUpdateStatus && (
                  <Link
                    href={`/dashboard/transfers/create?shipmentId=${s.id}`}
                    className={secondaryButton}
                  >
                    Dispatch to Branch
                  </Link>
                )}

                {canUpdateStatus && (
                  <Link
                    href={`/dashboard/deliveries/create?shipmentId=${s.id}`}
                    className={secondaryButton}
                  >
                    Assign Delivery
                  </Link>
                )}

                {open && (
                  <Link
                    href={`/dashboard/charges?shipmentId=${s.id}`}
                    className={secondaryButton}
                  >
                    Charges
                  </Link>
                )}

                {s.recordStatus !== "DRAFT" && (
                  <Link
                    href={`/dashboard/notifications/create?shipmentId=${s.id}`}
                    className={secondaryButton}
                  >
                    Notify Customer
                  </Link>
                )}

                <Link
                  href={`/dashboard/audit-logs?entity=Shipment&entityId=${s.id}`}
                  className={secondaryButton}
                >
                  Audit History
                </Link>

                {open &&
                  !s.invoices?.some(
                    (invoice) => invoice.status !== "CANCELLED",
                  ) && (
                    <Link
                      href={`/dashboard/invoices/create?shipmentId=${s.id}`}
                      className={secondaryButton}
                    >
                      Create Invoice
                    </Link>
                  )}

                {open && (
                  <Link
                    href={`${SHIPMENT_BASE_PATH}/${s.id}/edit`}
                    className={secondaryButton}
                  >
                    Edit
                  </Link>
                )}

                {open && (
                  <button
                    type="button"
                    disabled={busy}
                    className={dangerButton}
                    onClick={() => setCancelOpen(true)}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>

            {cancelled && s.cancellationReason && (
              <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">
                Cancelled: {s.cancellationReason}
              </p>
            )}

            {/* Summary numbers */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className={cardClass}>
                <p className="text-xs font-medium text-slate-500">Packages</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {s.packageCount}
                </p>
              </div>
              <div className={cardClass}>
                <p className="text-xs font-medium text-slate-500">
                  Total Weight
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {weightText(s.totalWeight)}
                </p>
              </div>
              <div className={cardClass}>
                <p className="text-xs font-medium text-slate-500">
                  Declared Value
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {s.declaredValue != null
                    ? moneyText(s.declaredValue, s.currency)
                    : "—"}
                </p>
              </div>
              <div className={cardClass}>
                <p className="text-xs font-medium text-slate-500">
                  Expected Delivery
                </p>
                <p
                  className={`mt-2 text-2xl font-bold ${isOverdue(s) ? "text-red-600" : "text-slate-900"}`}
                >
                  {formatDate(s.expectedDeliveryDate)}
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Parties */}
              <div className={cardClass}>
                <h2 className="mb-4 text-lg font-bold text-slate-900">
                  Sender and Receiver
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase text-blue-600">
                      Sender
                    </p>
                    <Info label="Name" value={s.sender?.name} />
                    <Info label="Phone" value={s.sender?.phone} />
                    <Info
                      label="Address"
                      value={s.pickupAddress || s.sender?.address}
                    />
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase text-emerald-600">
                      Receiver
                    </p>
                    <Info label="Name" value={s.receiver?.name} />
                    <Info label="Phone" value={s.receiver?.phone} />
                    <Info label="Delivery address" value={s.deliveryAddress} />
                  </div>
                </div>
              </div>

              {/* Route + service */}
              <div className={cardClass}>
                <h2 className="mb-4 text-lg font-bold text-slate-900">
                  Route and Service
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Info
                    label="Origin"
                    value={`${s.originCity}${s.originCountry ? `, ${s.originCountry}` : ""}`}
                  />
                  <Info
                    label="Destination"
                    value={`${s.destinationCity}${s.destinationCountry ? `, ${s.destinationCountry}` : ""}`}
                  />
                  <Info label="Origin branch" value={s.originBranch?.name} />
                  <Info
                    label="Destination branch"
                    value={s.destinationBranch?.name}
                  />
                  <Info
                    label="Service"
                    value={
                      s.serviceType
                        ? `${s.serviceType.name} (${s.serviceType.code})`
                        : ""
                    }
                  />
                  <Info label="Cargo mode" value={s.cargoMode} />
                  <Info label="Manual reference" value={s.manualReference} />
                  <Info
                    label="Delivered at"
                    value={formatDateTime(s.deliveredAt)}
                  />
                </div>
              </div>
            </div>

            {/* Cargo */}
            <div className={cardClass}>
              <h2 className="mb-4 text-lg font-bold text-slate-900">Cargo</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2 lg:col-span-3">
                  <Info label="Description" value={s.cargoDescription} />
                </div>
                <Info
                  label="Handling instructions"
                  value={s.handlingInstructions}
                />
                <Info
                  label="Dimensions (L x W x H cm)"
                  value={
                    s.length || s.width || s.height
                      ? `${s.length ?? "-"} x ${s.width ?? "-"} x ${s.height ?? "-"}`
                      : ""
                  }
                />
                <Info label="Internal notes" value={s.internalNotes} />
                <Info label="Created by" value={s.createdBy?.name} />
                <Info label="Created" value={formatDateTime(s.createdAt)} />
              </div>
            </div>

            {/* Packages */}
            <div className={cardClass}>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">Packages</h2>
                <Link
                  href={`/dashboard/packages?shipmentId=${s.id}`}
                  className="text-sm font-medium text-blue-600 hover:underline"
                >
                  Manage packages
                </Link>
              </div>

              {(s.packages?.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500">
                  No package rows. Totals were entered by hand.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead>
                      <tr className="border-y border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                        <th className="px-3 py-3">Barcode</th>
                        <th className="px-3 py-3">Type</th>
                        <th className="px-3 py-3">Qty</th>
                        <th className="px-3 py-3">Weight</th>
                        <th className="px-3 py-3">Size (cm)</th>
                        <th className="px-3 py-3">Contents</th>
                        <th className="px-3 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {s.packages?.map((pkg) => (
                        <tr key={pkg.id}>
                          <td className="px-3 py-3 font-semibold text-blue-700">
                            {pkg.packageNumber}
                          </td>
                          <td className="px-3 py-3">
                            {pkg.packageType || "—"}
                          </td>
                          <td className="px-3 py-3">{pkg.quantity}</td>
                          <td className="px-3 py-3">
                            {weightText(pkg.weight)}
                          </td>
                          <td className="px-3 py-3">
                            {pkg.length || pkg.width || pkg.height
                              ? `${pkg.length ?? "-"} x ${pkg.width ?? "-"} x ${pkg.height ?? "-"}`
                              : "—"}
                          </td>
                          <td className="px-3 py-3 text-slate-600">
                            {pkg.contentsDescription || "—"}
                          </td>
                          <td className="px-3 py-3">{pkg.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Timeline */}
            <div className={cardClass}>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">
                  Tracking History
                </h2>
                {s.recordStatus !== "DRAFT" && (
                  <Link
                    href={`/dashboard/tracking-events/create?shipmentId=${s.id}`}
                    className="text-sm font-medium text-blue-600 hover:underline"
                  >
                    Add note
                  </Link>
                )}
              </div>

              {(s.events?.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500">
                  No tracking events yet. A draft shipment has no history until
                  it is booked.
                </p>
              ) : (
                <ol className="space-y-4">
                  {s.events?.map((event) => (
                    <li key={event.id} className="flex gap-3">
                      <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full bg-blue-500" />
                      <div className="flex-1 border-b border-slate-100 pb-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <ShipmentStatusBadge value={event.status} />
                          {!event.isPublic && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                              Hidden from public
                            </span>
                          )}
                          <span className="text-xs text-slate-400">
                            {formatDateTime(event.eventTime)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-700">
                          {[event.branch?.name, event.location]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </p>
                        {event.publicNote && (
                          <p className="text-sm text-slate-600">
                            Public: {event.publicNote}
                          </p>
                        )}
                        {event.notes && (
                          <p className="text-sm text-slate-500">
                            Internal: {event.notes}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-slate-400">
                          by {event.createdBy?.name || "—"}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            {/* Billing + deliveries */}
            {((s.charges?.length ?? 0) > 0 ||
              (s.invoices?.length ?? 0) > 0 ||
              (s.deliveries?.length ?? 0) > 0) && (
              <div className="grid gap-6 lg:grid-cols-2">
                <div className={cardClass}>
                  <h2 className="mb-4 text-lg font-bold text-slate-900">
                    Charges and Invoices
                  </h2>
                  <ul className="space-y-2 text-sm">
                    {s.charges?.map((charge) => (
                      <li key={charge.id} className="flex justify-between">
                        <span className="text-slate-600">
                          {charge.type}
                          {charge.description ? ` · ${charge.description}` : ""}
                        </span>
                        <strong>{moneyText(charge.amount, s.currency)}</strong>
                      </li>
                    ))}
                    {s.invoices?.map((invoice) => (
                      <li
                        key={invoice.id}
                        className="flex justify-between border-t border-slate-100 pt-2"
                      >
                        <Link
                          href={`/dashboard/invoices/${invoice.id}`}
                          className="text-blue-700 hover:underline"
                        >
                          {invoice.invoiceNumber} · {invoice.status}
                        </Link>
                        <span>
                          {moneyText(invoice.paidAmount)} /{" "}
                          <strong>{moneyText(invoice.total)}</strong>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={cardClass}>
                  <h2 className="mb-4 text-lg font-bold text-slate-900">
                    Deliveries
                  </h2>
                  <ul className="space-y-2 text-sm">
                    {s.deliveries?.map((delivery) => (
                      <li key={delivery.id} className="flex justify-between">
                        <span className="text-blue-700">
                          {delivery.deliveryNumber}
                        </span>
                        <span className="text-slate-600">
                          {delivery.status} ·{" "}
                          {formatDate(
                            delivery.completedAt || delivery.plannedDate,
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Update status */}
      {statusOpen && (
        <Modal title="Update Status" onClose={() => setStatusOpen(false)}>
          <form onSubmit={submitStatus} className="space-y-4">
            <p className="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">
              Adds a tracking event. The normal flow only moves forward (steps
              can be skipped); exceptions can be set at any time.
            </p>

            <Field label="New Status *">
              <select
                className={inputClass}
                required
                value={statusForm.status}
                onChange={(e) =>
                  setStatusForm((p) => ({ ...p, status: e.target.value }))
                }
              >
                <option value="">Select status</option>
                {UPDATABLE_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Branch / Hub"
              hint="Where the shipment is now. Empty keeps the current branch."
            >
              <select
                className={inputClass}
                value={statusForm.branchId}
                onChange={(e) =>
                  setStatusForm((p) => ({ ...p, branchId: e.target.value }))
                }
              >
                <option value="">Keep current</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} ({branch.code})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Location">
              <input
                className={inputClass}
                value={statusForm.location}
                placeholder="e.g. Chattogram highway"
                onChange={(e) =>
                  setStatusForm((p) => ({ ...p, location: e.target.value }))
                }
              />
            </Field>

            <Field
              label="Public Note"
              hint="Shown to the customer on the tracking page."
            >
              <input
                className={inputClass}
                value={statusForm.publicNote}
                onChange={(e) =>
                  setStatusForm((p) => ({ ...p, publicNote: e.target.value }))
                }
              />
            </Field>

            <Field label="Internal Note">
              <textarea
                className={inputClass}
                rows={2}
                value={statusForm.notes}
                onChange={(e) =>
                  setStatusForm((p) => ({ ...p, notes: e.target.value }))
                }
              />
            </Field>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300"
                checked={statusForm.isPublic}
                onChange={(e) =>
                  setStatusForm((p) => ({ ...p, isPublic: e.target.checked }))
                }
              />
              Show this event on the public tracking page
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setStatusOpen(false)}
              >
                Back
              </button>
              <button type="submit" className={buttonClass} disabled={busy}>
                {busy ? "Saving..." : "Update Status"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Cancel */}
      {cancelOpen && (
        <Modal title="Cancel Shipment" onClose={() => setCancelOpen(false)}>
          <form onSubmit={submitCancel} className="space-y-4">
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              Cancelling cannot be undone. A delivered, returned or lost
              shipment cannot be cancelled.
            </p>

            <Field label="Cancellation Reason *">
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
                Back
              </button>
              <button type="submit" className={dangerButton} disabled={busy}>
                {busy ? "Cancelling..." : "Cancel Shipment"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
