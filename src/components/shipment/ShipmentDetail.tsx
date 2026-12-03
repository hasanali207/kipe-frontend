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
import useBranchOptions from "@/components/warehouse-location/useBranchOptions";
import { ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  RecordStatusBadge,
  SHIPMENT_BASE_PATH,
  Shipment,
  ShipmentStatusBadge,
  TERMINAL_STATUSES,
  UPDATABLE_STATUS_OPTIONS,
  formatDateTime,
  isOverdue,
  moneyText,
  weightText,
} from "./shipment.shared";
import { useLang } from "../Homepages/LanguageProvider";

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
  const { t } = useLang();
  const dashboardBase = useDashboardPath("/dashboard");
  const shipmentBasePath = useDashboardPath(SHIPMENT_BASE_PATH);
  const { confirm, confirmDialog } = useConfirm();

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
      toast.error(
        errorMessage(error, t("Failed to load shipment", "Échec du chargement de l'expédition")),
      );
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    if (id) void load();
  }, [id, load]);

  // ---------- actions ----------

  const runAction = async (path: string, message: string, success: string) => {
    if (!(await confirm(message))) return;

    setBusy(true);

    try {
      await api.patch(`/api/v1/shipments/${id}/${path}`);
      toast.success(success);
      await load();
    } catch (error: any) {
      toast.error(errorMessage(error, t("Action failed", "Échec de l'action")));
    } finally {
      setBusy(false);
    }
  };

  const submitStatus = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!statusForm.status) {
      toast.error(t("Select a status", "Sélectionnez un statut"));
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

      toast.success(t("Status updated", "Statut mis à jour"));
      setStatusOpen(false);
      setStatusForm(initialStatusForm);
      await load();
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to update status", "Échec de la mise à jour du statut")),
      );
    } finally {
      setBusy(false);
    }
  };

  const submitCancel = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (cancelReason.trim().length < 3) {
      toast.error(t("Enter a cancellation reason", "Saisissez un motif d'annulation"));
      return;
    }

    setBusy(true);

    try {
      await api.patch(`/api/v1/shipments/${id}/cancel`, { reason: cancelReason.trim() });
      toast.success(t("Shipment cancelled", "Expédition annulée"));
      setCancelOpen(false);
      setCancelReason("");
      await load();
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to cancel shipment", "Échec de l'annulation de l'expédition"),
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  // ---------- derived ----------

  const s = shipment;
  const finished = s ? TERMINAL_STATUSES.includes(s.status) : false;
  const cancelled = s?.recordStatus === "CANCELLED";
  const open = Boolean(s) && !finished && !cancelled;
  const canUpdateStatus = open && (s?.recordStatus === "BOOKED" || s?.recordStatus === "CONFIRMED");

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          eyebrow={t("Cargo", "Fret")}
          title={s ? s.trackingNumber : t("Shipment", "Expédition")}
          subtitle={
            s
              ? t(
                  `${s.originCity} → ${s.destinationCity} · booked ${formatDate(s.bookingDate)}`,
                  `${s.originCity} → ${s.destinationCity} · réservée le ${formatDate(s.bookingDate)}`,
                )
              : ""
          }
          actions={
            <>
              <Link href={shipmentBasePath} className={secondaryButton}>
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
            </>
          }
        />

        {loading && !s && (
          <div className={`${cardClass} text-sm text-slate-500`}>
            {t("Loading shipment...", "Chargement de l'expédition...")}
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
                    {t("Overdue", "En retard")}
                  </span>
                )}
                <span className="text-sm text-slate-500">
                  {t("Now at:", "Actuellement à :")}{" "}
                  <strong className="text-slate-700">{s.currentBranch?.name || "—"}</strong>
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
                        t(
                          "Book this shipment? It becomes visible on tracking.",
                          "Réserver cette expédition ? Elle devient visible sur le suivi.",
                        ),
                        t("Shipment booked", "Expédition réservée"),
                      )
                    }
                  >
                    {t("Book Shipment", "Réserver l'expédition")}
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
                        t("Confirm this booking?", "Confirmer cette réservation ?"),
                        t("Shipment confirmed", "Expédition confirmée"),
                      )
                    }
                  >
                    {t("Confirm", "Confirmer")}
                  </button>
                )}

                {canUpdateStatus && (
                  <button
                    type="button"
                    disabled={busy}
                    className={buttonClass}
                    onClick={() => setStatusOpen(true)}
                  >
                    {t("Update Status", "Mettre à jour le statut")}
                  </button>
                )}

                {canUpdateStatus && (
                  <Link
                    href={`${dashboardBase}/transfers/create?shipmentId=${s.id}`}
                    className={secondaryButton}
                  >
                    {t("Dispatch to Branch", "Expédier vers une agence")}
                  </Link>
                )}

                {canUpdateStatus && (
                  <Link
                    href={`${dashboardBase}/deliveries/create?shipmentId=${s.id}`}
                    className={secondaryButton}
                  >
                    {t("Assign Delivery", "Attribuer une livraison")}
                  </Link>
                )}

                {open && (
                  <Link
                    href={`${dashboardBase}/charges?shipmentId=${s.id}`}
                    className={secondaryButton}
                  >
                    {t("Charges", "Frais")}
                  </Link>
                )}

                {s.recordStatus !== "DRAFT" && (
                  <Link
                    href={`${dashboardBase}/notifications/create?shipmentId=${s.id}`}
                    className={secondaryButton}
                  >
                    {t("Notify Customer", "Notifier le client")}
                  </Link>
                )}

                <Link
                  href={`${dashboardBase}/audit-logs?entity=Shipment&entityId=${s.id}`}
                  className={secondaryButton}
                >
                  {t("Audit History", "Historique d'audit")}
                </Link>

                {open && !s.invoices?.some((invoice) => invoice.status !== "CANCELLED") && (
                  <Link
                    href={`${dashboardBase}/invoices/create?shipmentId=${s.id}`}
                    className={secondaryButton}
                  >
                    {t("Create Invoice", "Créer une facture")}
                  </Link>
                )}

                {open && (
                  <Link href={`${shipmentBasePath}/${s.id}/edit`} className={secondaryButton}>
                    {t("Edit", "Modifier")}
                  </Link>
                )}

                {open && (
                  <button
                    type="button"
                    disabled={busy}
                    className={dangerButton}
                    onClick={() => setCancelOpen(true)}
                  >
                    {t("Cancel", "Annuler")}
                  </button>
                )}
              </div>
            </div>

            {cancelled && s.cancellationReason && (
              <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">
                {t("Cancelled:", "Annulée :")} {s.cancellationReason}
              </p>
            )}

            {/* Summary numbers */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className={cardClass}>
                <p className="text-xs font-medium text-slate-500">{t("Packages", "Colis")}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{s.packageCount}</p>
              </div>
              <div className={cardClass}>
                <p className="text-xs font-medium text-slate-500">
                  {t("Total Weight", "Poids total")}
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {weightText(s.totalWeight)}
                </p>
              </div>
              <div className={cardClass}>
                <p className="text-xs font-medium text-slate-500">
                  {t("Declared Value", "Valeur déclarée")}
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {s.declaredValue != null ? moneyText(s.declaredValue, s.currency) : "—"}
                </p>
              </div>
              <div className={cardClass}>
                <p className="text-xs font-medium text-slate-500">
                  {t("Expected Delivery", "Livraison prévue")}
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
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                  {t("Sender and Receiver", "Expéditeur et destinataire")}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase text-blue-600">
                      {t("Sender", "Expéditeur")}
                    </p>
                    <Info label={t("Name", "Nom")} value={s.sender?.name} />
                    <Info label={t("Phone", "Téléphone")} value={s.sender?.phone} />
                    <Info
                      label={t("Address", "Adresse")}
                      value={s.pickupAddress || s.sender?.address}
                    />
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase text-emerald-600">
                      {t("Receiver", "Destinataire")}
                    </p>
                    <Info label={t("Name", "Nom")} value={s.receiver?.name} />
                    <Info label={t("Phone", "Téléphone")} value={s.receiver?.phone} />
                    <Info
                      label={t("Delivery address", "Adresse de livraison")}
                      value={s.deliveryAddress}
                    />
                  </div>
                </div>
              </div>

              {/* Route + service */}
              <div className={cardClass}>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                  {t("Route and Service", "Itinéraire et service")}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Info
                    label={t("Origin", "Origine")}
                    value={`${s.originCity}${s.originCountry ? `, ${s.originCountry}` : ""}`}
                  />
                  <Info
                    label={t("Destination", "Destination")}
                    value={`${s.destinationCity}${s.destinationCountry ? `, ${s.destinationCountry}` : ""}`}
                  />
                  <Info
                    label={t("Origin branch", "Agence d'origine")}
                    value={s.originBranch?.name}
                  />
                  <Info
                    label={t("Destination branch", "Agence de destination")}
                    value={s.destinationBranch?.name}
                  />
                  <Info
                    label={t("Service", "Service")}
                    value={s.serviceType ? `${s.serviceType.name} (${s.serviceType.code})` : ""}
                  />
                  <Info label={t("Cargo mode", "Mode de fret")} value={s.cargoMode} />
                  <Info
                    label={t("Manual reference", "Référence manuelle")}
                    value={s.manualReference}
                  />
                  <Info
                    label={t("Delivered at", "Livrée le")}
                    value={formatDateTime(s.deliveredAt)}
                  />
                </div>
              </div>
            </div>

            {/* Cargo */}
            <div className={cardClass}>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                {t("Cargo", "Fret")}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2 lg:col-span-3">
                  <Info label={t("Description", "Description")} value={s.cargoDescription} />
                </div>
                <Info
                  label={t("Handling instructions", "Instructions de manutention")}
                  value={s.handlingInstructions}
                />
                <Info
                  label={t("Dimensions (L x W x H cm)", "Dimensions (L x l x H cm)")}
                  value={
                    s.length || s.width || s.height
                      ? `${s.length ?? "-"} x ${s.width ?? "-"} x ${s.height ?? "-"}`
                      : ""
                  }
                />
                <Info label={t("Internal notes", "Notes internes")} value={s.internalNotes} />
                <Info label={t("Created by", "Créé par")} value={s.createdBy?.name} />
                <Info label={t("Created", "Créé le")} value={formatDateTime(s.createdAt)} />
              </div>
            </div>

            {/* Packages */}
            <div className={cardClass}>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                  {t("Packages", "Colis")}
                </h2>
                <Link
                  href={`${dashboardBase}/packages?shipmentId=${s.id}`}
                  className="text-sm font-medium text-blue-600 hover:underline"
                >
                  {t("Manage packages", "Gérer les colis")}
                </Link>
              </div>

              {(s.packages?.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500">
                  {t(
                    "No package rows. Totals were entered by hand.",
                    "Aucune ligne de colis. Les totaux ont été saisis manuellement.",
                  )}
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead>
                      <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="whitespace-nowrap px-4 py-3.5">
                          {t("Barcode", "Code-barres")}
                        </th>
                        <th className="whitespace-nowrap px-4 py-3.5">{t("Type", "Type")}</th>
                        <th className="whitespace-nowrap px-4 py-3.5">{t("Qty", "Qté")}</th>
                        <th className="whitespace-nowrap px-4 py-3.5">{t("Weight", "Poids")}</th>
                        <th className="whitespace-nowrap px-4 py-3.5">
                          {t("Size (cm)", "Dimensions (cm)")}
                        </th>
                        <th className="whitespace-nowrap px-4 py-3.5">
                          {t("Contents", "Contenu")}
                        </th>
                        <th className="whitespace-nowrap px-4 py-3.5">{t("Status", "Statut")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {s.packages?.map((pkg) => (
                        <tr key={pkg.id}>
                          <td className="px-4 py-3 font-semibold text-blue-700">
                            {pkg.packageNumber}
                          </td>
                          <td className="px-4 py-3">{pkg.packageType || "—"}</td>
                          <td className="px-4 py-3">{pkg.quantity}</td>
                          <td className="px-4 py-3">{weightText(pkg.weight)}</td>
                          <td className="px-4 py-3">
                            {pkg.length || pkg.width || pkg.height
                              ? `${pkg.length ?? "-"} x ${pkg.width ?? "-"} x ${pkg.height ?? "-"}`
                              : "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {pkg.contentsDescription || "—"}
                          </td>
                          <td className="px-4 py-3">{pkg.status}</td>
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
                <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                  {t("Tracking History", "Historique de suivi")}
                </h2>
                {s.recordStatus !== "DRAFT" && (
                  <Link
                    href={`${dashboardBase}/tracking-events/create?shipmentId=${s.id}`}
                    className="text-sm font-medium text-blue-600 hover:underline"
                  >
                    {t("Add note", "Ajouter une note")}
                  </Link>
                )}
              </div>

              {(s.events?.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500">
                  {t(
                    "No tracking events yet. A draft shipment has no history until it is booked.",
                    "Aucun événement de suivi pour le moment. Un brouillon n'a pas d'historique tant qu'il n'est pas réservé.",
                  )}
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
                              {t("Hidden from public", "Masqué au public")}
                            </span>
                          )}
                          <span className="text-xs text-slate-400">
                            {formatDateTime(event.eventTime)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-700">
                          {[event.branch?.name, event.location].filter(Boolean).join(" · ") || "—"}
                        </p>
                        {event.publicNote && (
                          <p className="text-sm text-slate-600">
                            {t("Public:", "Public :")} {event.publicNote}
                          </p>
                        )}
                        {event.notes && (
                          <p className="text-sm text-slate-500">
                            {t("Internal:", "Interne :")} {event.notes}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-slate-400">
                          {t("by", "par")} {event.createdBy?.name || "—"}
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
                  <h2 className="mb-4 flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                    {t("Charges and Invoices", "Frais et factures")}
                  </h2>
                  <ul className="space-y-2 text-sm">
                    {s.charges?.map((charge) => (
                      <li key={charge.id} className="flex justify-between">
                        <span className="text-slate-600">
                          {charge.type}
                          {charge.description
                            ? t(` · ${charge.description}`, ` · ${charge.description}`)
                            : ""}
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
                          href={`${dashboardBase}/invoices/${invoice.id}`}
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
                  <h2 className="mb-4 flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                    {t("Deliveries", "Livraisons")}
                  </h2>
                  <ul className="space-y-2 text-sm">
                    {s.deliveries?.map((delivery) => (
                      <li key={delivery.id} className="flex justify-between">
                        <span className="text-blue-700">{delivery.deliveryNumber}</span>
                        <span className="text-slate-600">
                          {delivery.status} ·{" "}
                          {formatDate(delivery.completedAt || delivery.plannedDate)}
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
        <Modal
          title={t("Update Status", "Mettre à jour le statut")}
          onClose={() => setStatusOpen(false)}
        >
          <form onSubmit={submitStatus} className="space-y-4">
            <p className="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">
              {t(
                "Adds a tracking event. The normal flow only moves forward (steps can be skipped); exceptions can be set at any time.",
                "Ajoute un événement de suivi. Le flux normal ne fait qu'avancer (des étapes peuvent être sautées) ; les exceptions peuvent être définies à tout moment.",
              )}
            </p>

            <Field label={t("New Status *", "Nouveau statut *")}>
              <select
                className={inputClass}
                required
                value={statusForm.status}
                onChange={(e) => setStatusForm((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="">{t("Select status", "Sélectionner un statut")}</option>
                {UPDATABLE_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label={t("Branch / Hub", "Agence / Centre")}
              hint={t(
                "Where the shipment is now. Empty keeps the current branch.",
                "Où se trouve l'expédition actuellement. Vide = conserver l'agence actuelle.",
              )}
            >
              <select
                className={inputClass}
                value={statusForm.branchId}
                onChange={(e) => setStatusForm((p) => ({ ...p, branchId: e.target.value }))}
              >
                <option value="">{t("Keep current", "Conserver l'actuelle")}</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} ({branch.code})
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t("Location", "Emplacement")}>
              <input
                className={inputClass}
                value={statusForm.location}
                placeholder={t("e.g. Chattogram highway", "ex. Autoroute de Chattogram")}
                onChange={(e) => setStatusForm((p) => ({ ...p, location: e.target.value }))}
              />
            </Field>

            <Field
              label={t("Public Note", "Note publique")}
              hint={t(
                "Shown to the customer on the tracking page.",
                "Affichée au client sur la page de suivi.",
              )}
            >
              <input
                className={inputClass}
                value={statusForm.publicNote}
                onChange={(e) => setStatusForm((p) => ({ ...p, publicNote: e.target.value }))}
              />
            </Field>

            <Field label={t("Internal Note", "Note interne")}>
              <textarea
                className={inputClass}
                rows={2}
                value={statusForm.notes}
                onChange={(e) => setStatusForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </Field>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300"
                checked={statusForm.isPublic}
                onChange={(e) => setStatusForm((p) => ({ ...p, isPublic: e.target.checked }))}
              />
              {t(
                "Show this event on the public tracking page",
                "Afficher cet événement sur la page de suivi publique",
              )}
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setStatusOpen(false)}
              >
                {t("Back", "Retour")}
              </button>
              <button type="submit" className={buttonClass} disabled={busy}>
                {busy
                  ? t("Saving...", "Enregistrement...")
                  : t("Update Status", "Mettre à jour le statut")}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Cancel */}
      {cancelOpen && (
        <Modal
          title={t("Cancel Shipment", "Annuler l'expédition")}
          onClose={() => setCancelOpen(false)}
        >
          <form onSubmit={submitCancel} className="space-y-4">
            <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              {t(
                "Cancelling cannot be undone. A delivered, returned or lost shipment cannot be cancelled.",
                "L'annulation est irréversible. Une expédition livrée, retournée ou perdue ne peut pas être annulée.",
              )}
            </p>

            <Field label={t("Cancellation Reason *", "Motif d'annulation *")}>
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
                  : t("Cancel Shipment", "Annuler l'expédition")}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {confirmDialog}
    </div>
  );
}
