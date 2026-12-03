"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  Field,
  buttonClass,
  errorMessage,
  inputClass,
  secondaryButton,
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
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CHARGE_BASE_PATH, CHARGE_TYPES, Charge } from "./billing.shared";
import { useLang } from "../Homepages/LanguageProvider";

type FormState = { type: string; description: string; amount: string };

const initialForm: FormState = { type: "FREIGHT", description: "", amount: "" };

export default function ChargeForm({ mode, embedded = false, onSuccess }: CrudFormProps) {
  const { t } = useLang();
  const chargeBasePath = useDashboardPath(CHARGE_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = mode === "edit" ? String(params?.id ?? "") : "";
  const presetShipmentId = mode === "create" ? searchParams.get("shipmentId") : null;

  const [form, setForm] = useState<FormState>(initialForm);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [shipment, setShipment] = useState<ShipmentRef | null>(null);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [loading, setLoading] = useState(mode === "edit" || Boolean(presetShipmentId));
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const listHref = shipment ? `${chargeBasePath}?shipmentId=${shipment.id}` : chargeBasePath;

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

  useEffect(() => {
    if (mode !== "edit" || !id) return;

    let cancelled = false;

    api
      .get(`/api/v1/charges/${id}`)
      .then((res) => {
        if (cancelled) return;

        const data = res?.data?.data as Charge;
        const next: FormState = {
          type: data.type,
          description: data.description ?? "",
          amount: String(Number(data.amount)),
        };

        setForm(next);
        setOriginal(next);
        setTrackingNumber(data.shipment?.trackingNumber ?? "");
        if (data.shipment) setShipment(data.shipment as unknown as ShipmentRef);
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(error, t("Failed to load charge", "Échec du chargement des frais")),
          );
          router.push(chargeBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, id, router, t, chargeBasePath]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (mode === "create" && !shipment) {
      toast.error(t("Select the shipment", "Sélectionnez l'expédition"));
      return;
    }

    const amount = Number(form.amount);

    if (form.amount.trim() === "" || Number.isNaN(amount) || amount < 0) {
      toast.error(t("Enter a valid amount", "Saisissez un montant valide"));
      return;
    }

    setSaving(true);

    try {
      if (mode === "create") {
        const payload: Record<string, unknown> = {
          shipmentId: shipment?.id,
          type: form.type,
          amount,
        };
        if (form.description.trim()) payload.description = form.description.trim();

        await api.post("/api/v1/charges", payload);
        toast.success(t("Charge added", "Frais ajoutés"));
        router.push(listHref);
        return;
      }

      if (!original) return;

      const payload: Record<string, unknown> = {};

      if (form.type !== original.type) payload.type = form.type;
      if (form.description.trim() !== original.description)
        payload.description = form.description.trim();
      if (amount !== Number(original.amount)) payload.amount = amount;

      if (Object.keys(payload).length === 0) {
        toast(t("No changes to save", "Aucune modification à enregistrer"));
        setSaving(false);
        return;
      }

      await api.patch(`/api/v1/charges/${id}`, payload);
      toast.success(t("Charge updated", "Frais mis à jour"));
      router.push(listHref);
    } catch (error: any) {
      console.error("SAVE CHARGE ERROR:", error);
      toast.error(
        errorMessage(error, t("Failed to save charge", "Échec de l'enregistrement des frais")),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormShell
      embedded={embedded}
      mode={mode}
      eyebrow={t("Billing", "Facturation")}
      title={
        mode === "create"
          ? t("New Charge", "Nouveaux frais")
          : t("Edit Charge", "Modifier les frais")
      }
      subtitle={t(
        "Charges cannot change once an invoice has been issued for the shipment.",
        "Les frais ne peuvent plus changer une fois qu'une facture a été émise pour l'expédition.",
      )}
      actions={
        <Link href={listHref} className={secondaryButton}>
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
                  mode="any"
                  value={shipment}
                  onChange={setShipment}
                />
              ) : (
                <Field
                  label={t("Shipment", "Expédition")}
                  hint={t(
                    "The shipment of a charge cannot be changed.",
                    "L'expédition d'un frais ne peut pas être modifiée.",
                  )}
                >
                  <input className={inputClass} disabled value={trackingNumber} />
                </Field>
              )}
            </div>

            <Field label={t("Type *", "Type *")}>
              <select
                className={inputClass}
                value={form.type}
                onChange={(e) => set("type", e.target.value)}
              >
                {CHARGE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t("Amount *", "Montant *")}>
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) => set("amount", e.target.value)}
              />
            </Field>

            <div className="sm:col-span-2">
              <Field label={t("Description", "Description")}>
                <input
                  className={inputClass}
                  value={form.description}
                  placeholder={t("e.g. Extra bubble wrap", "ex. Papier bulle supplémentaire")}
                  onChange={(e) => set("description", e.target.value)}
                />
              </Field>
            </div>
          </div>

          <div className={formFooterClass}>
            {!embedded && (
              <Link href={listHref} className={secondaryButton}>
                {t("Cancel", "Annuler")}
              </Link>
            )}
            <button type="submit" disabled={saving} className={buttonClass}>
              {saving
                ? t("Saving...", "Enregistrement...")
                : mode === "create"
                  ? t("Add Charge", "Ajouter les frais")
                  : t("Save Changes", "Enregistrer les modifications")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
