"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  Field,
  buttonClass,
  errorMessage,
  inputClass,
  secondaryButton,
  unwrapList,
  FormShell,
  CrudFormProps,
  useFormRouter,
  formLoadingClass,
  formClass,
  formGridClass,
  formFooterClass,
} from "@/components/shared/crud-ui";
import ShipmentPicker from "@/components/package/ShipmentPicker";
import { ShipmentRef } from "@/components/package/package.shared";
import { dateInputValue } from "@/components/shipment/shipment.shared";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { DELIVERY_BASE_PATH, Delivery, Driver } from "./delivery.shared";
import { useLang } from "../Homepages/LanguageProvider";

type FormState = {
  assignTo: "DRIVER" | "PARTNER";
  assignedToId: string;
  partnerName: string;
  vehicle: string;
  plannedDate: string;
  notes: string;
};

const initialForm: FormState = {
  assignTo: "DRIVER",
  assignedToId: "",
  partnerName: "",
  vehicle: "",
  plannedDate: "",
  notes: "",
};

// Create = assign a delivery. Edit = change driver / partner / vehicle / date / notes.
export default function DeliveryForm({ mode, embedded = false, onSuccess }: CrudFormProps) {
  const { t } = useLang();
  const deliveryBasePath = useDashboardPath(DELIVERY_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = mode === "edit" ? String(params?.id ?? "") : "";
  const presetShipmentId = mode === "create" ? searchParams.get("shipmentId") : null;

  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [form, setForm] = useState<FormState>(initialForm);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [shipment, setShipment] = useState<ShipmentRef | null>(null);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [loading, setLoading] = useState(mode === "edit" || Boolean(presetShipmentId));
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const blocked =
    mode === "edit" && delivery ? !["ASSIGNED", "FAILED"].includes(delivery.status) : false;

  // active delivery staff
  useEffect(() => {
    api
      .get("/api/v1/deliveries/drivers")
      .then((res) => setDrivers(unwrapList(res)))
      .catch(() => setDrivers([]));
  }, []);

  // prefill the shipment when opened from a shipment
  useEffect(() => {
    if (!presetShipmentId) return;

    let cancelled = false;

    api
      .get(`/api/v1/shipments/${presetShipmentId}`)
      .then((res) => {
        if (!cancelled) setShipment(res?.data?.data as ShipmentRef);
      })
      .catch(() => {
        if (!cancelled)
          toast.error(t("Failed to load the shipment", "Échec du chargement de l'expédition"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [presetShipmentId, t]);

  // load the delivery for edit
  useEffect(() => {
    if (mode !== "edit" || !id) return;

    let cancelled = false;

    api
      .get(`/api/v1/deliveries/${id}`)
      .then((res) => {
        if (cancelled) return;

        const data = res?.data?.data as Delivery;
        const next: FormState = {
          assignTo: data.assignedToId ? "DRIVER" : "PARTNER",
          assignedToId: data.assignedToId ?? "",
          partnerName: data.partnerName ?? "",
          vehicle: data.vehicle ?? "",
          plannedDate: dateInputValue(data.plannedDate),
          notes: data.notes ?? "",
        };

        setDelivery(data);
        setForm(next);
        setOriginal(next);
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(
              error,
              t("Failed to load delivery", "Échec du chargement de la livraison"),
            ),
          );
          router.push(deliveryBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, id, router, t, deliveryBasePath]);

  const validate = () => {
    if (mode === "create" && !shipment)
      return t("Select the shipment", "Sélectionnez l'expédition");

    if (form.assignTo === "DRIVER" && !form.assignedToId) {
      return t(
        "Select a delivery staff member (or choose a delivery partner)",
        "Sélectionnez un livreur (ou choisissez un partenaire de livraison)",
      );
    }

    if (form.assignTo === "PARTNER" && form.partnerName.trim().length < 2) {
      return t("Enter the delivery partner name", "Saisissez le nom du partenaire de livraison");
    }

    return "";
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const problem = validate();
    if (problem) {
      toast.error(problem);
      return;
    }

    setSaving(true);

    try {
      if (mode === "create") {
        const payload: Record<string, unknown> = { shipmentId: shipment?.id };

        if (form.assignTo === "DRIVER") payload.assignedToId = form.assignedToId;
        else payload.partnerName = form.partnerName.trim();

        if (form.vehicle.trim()) payload.vehicle = form.vehicle.trim();
        if (form.plannedDate) payload.plannedDate = form.plannedDate;
        if (form.notes.trim()) payload.notes = form.notes.trim();

        await api.post("/api/v1/deliveries", payload);
        toast.success(t("Delivery assigned", "Livraison attribuée"));
        router.push(deliveryBasePath);
        return;
      }

      // ----- edit: send only what changed -----
      if (!original) return;

      const payload: Record<string, unknown> = {};

      const nextDriver = form.assignTo === "DRIVER" ? form.assignedToId : "";
      const nextPartner = form.assignTo === "PARTNER" ? form.partnerName.trim() : "";

      if (nextDriver !== original.assignedToId) payload.assignedToId = nextDriver || null;
      if (nextPartner !== original.partnerName.trim()) payload.partnerName = nextPartner;
      if (form.vehicle.trim() !== original.vehicle) payload.vehicle = form.vehicle.trim();
      if (form.plannedDate !== original.plannedDate) payload.plannedDate = form.plannedDate || null;
      if (form.notes.trim() !== original.notes) payload.notes = form.notes.trim();

      if (Object.keys(payload).length === 0) {
        toast(t("No changes to save", "Aucune modification à enregistrer"));
        setSaving(false);
        return;
      }

      await api.patch(`/api/v1/deliveries/${id}`, payload);
      toast.success(t("Delivery updated", "Livraison mise à jour"));
      router.push(deliveryBasePath);
    } catch (error: any) {
      console.error("SAVE DELIVERY ERROR:", error);
      toast.error(
        errorMessage(
          error,
          t("Failed to save delivery", "Échec de l'enregistrement de la livraison"),
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormShell
      embedded={embedded}
      mode={mode}
      eyebrow={t("Logistics", "Logistique")}
      title={
        mode === "create"
          ? t("New Delivery", "Nouvelle livraison")
          : t(
              `Edit ${delivery?.deliveryNumber ?? "Delivery"}`,
              `Modifier ${delivery?.deliveryNumber ?? "la livraison"}`,
            )
      }
      subtitle={
        mode === "create"
          ? t(
              "Assign a shipment to delivery staff or to a delivery partner.",
              "Attribuez une expédition à un livreur ou à un partenaire de livraison.",
            )
          : blocked
            ? t(
                "Only an assigned or failed delivery can be edited.",
                "Seule une livraison attribuée ou échouée peut être modifiée.",
              )
            : t(
                "Change who delivers, the vehicle, the planned date or the notes.",
                "Modifiez le livreur, le véhicule, la date prévue ou les notes.",
              )
      }
      actions={
        <Link href={deliveryBasePath} className={secondaryButton}>
          <ArrowLeft size={16} />
          {t("Back to list", "Retour à la liste")}
        </Link>
      }
    >
      {loading ? (
        <div className={formLoadingClass}>{t("Loading...", "Chargement...")}</div>
      ) : (
        <form onSubmit={submit} className={formClass}>
          <div className={formGridClass}>
            <div className="sm:col-span-2">
              {mode === "create" ? (
                <ShipmentPicker
                  label={t("Shipment *", "Expédition *")}
                  mode="delivery"
                  value={shipment}
                  onChange={setShipment}
                />
              ) : (
                <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                  <strong className="text-slate-800">{delivery?.shipment?.trackingNumber}</strong>
                  {" · "}
                  {delivery?.shipment?.receiver?.name} · {delivery?.shipment?.deliveryAddress}
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <p className="text-sm font-medium text-slate-700">
                {t("Delivered by", "Livrée par")}
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(["DRIVER", "PARTNER"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    disabled={blocked}
                    onClick={() => set("assignTo", type)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                      form.assignTo === type
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {type === "DRIVER"
                      ? t("Delivery staff", "Livreur")
                      : t("Delivery partner", "Partenaire de livraison")}
                  </button>
                ))}
              </div>
            </div>

            {form.assignTo === "DRIVER" ? (
              <div className="sm:col-span-2">
                <Field
                  label={t("Delivery Staff *", "Livreur *")}
                  hint={
                    drivers.length === 0
                      ? t(
                          "No active delivery staff found. Use a delivery partner instead.",
                          "Aucun livreur actif trouvé. Utilisez plutôt un partenaire de livraison.",
                        )
                      : undefined
                  }
                >
                  <select
                    className={inputClass}
                    disabled={blocked}
                    value={form.assignedToId}
                    onChange={(e) => set("assignedToId", e.target.value)}
                  >
                    <option value="">
                      {t("Select delivery staff", "Sélectionner un livreur")}
                    </option>
                    {drivers.map((driver) => (
                      <option key={driver.id} value={driver.id}>
                        {driver.name}
                        {driver.phone ? t(` - ${driver.phone}`, ` - ${driver.phone}`) : ""}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            ) : (
              <div className="sm:col-span-2">
                <Field label={t("Partner Name *", "Nom du partenaire *")}>
                  <input
                    className={inputClass}
                    disabled={blocked}
                    value={form.partnerName}
                    placeholder={t("e.g. Fast Couriers Ltd", "ex. Fast Couriers Ltd")}
                    onChange={(e) => set("partnerName", e.target.value)}
                  />
                </Field>
              </div>
            )}

            <Field label={t("Vehicle", "Véhicule")}>
              <input
                className={inputClass}
                disabled={blocked}
                value={form.vehicle}
                placeholder={t("e.g. Van DHK-1234", "ex. Fourgon DHK-1234")}
                onChange={(e) => set("vehicle", e.target.value)}
              />
            </Field>

            <Field label={t("Planned Date", "Date prévue")}>
              <input
                className={inputClass}
                type="date"
                disabled={blocked}
                value={form.plannedDate}
                onChange={(e) => set("plannedDate", e.target.value)}
              />
            </Field>

            <div className="sm:col-span-2">
              <Field label={t("Notes", "Notes")}>
                <textarea
                  className={inputClass}
                  rows={3}
                  disabled={blocked}
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                />
              </Field>
            </div>
          </div>

          <div className={formFooterClass}>
            {!embedded && (
              <Link href={deliveryBasePath} className={secondaryButton}>
                {t("Cancel", "Annuler")}
              </Link>
            )}
            <button type="submit" disabled={saving || blocked} className={buttonClass}>
              {saving
                ? t("Saving...", "Enregistrement...")
                : mode === "create"
                  ? t("Assign Delivery", "Attribuer une livraison")
                  : t("Save Changes", "Enregistrer les modifications")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
