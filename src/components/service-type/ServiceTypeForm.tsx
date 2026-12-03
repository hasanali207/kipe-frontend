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
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CARGO_MODE_OPTIONS,
  PRICING_TYPE_OPTIONS,
  SERVICE_TYPE_BASE_PATH,
  ServiceType,
} from "./service-type.shared";
import { useLang } from "../Homepages/LanguageProvider";

type FormState = {
  code: string;
  name: string;
  description: string;
  cargoMode: string;
  pricingType: string;
  baseCharge: string;
  perKgRate: string;
  minCharge: string;
  handlingFee: string;
  insuranceRatePercent: string;
  estimatedDays: string;
  isActive: boolean;
};

const initialForm: FormState = {
  code: "",
  name: "",
  description: "",
  cargoMode: "ROAD",
  pricingType: "WEIGHT_BASED",
  baseCharge: "0",
  perKgRate: "0",
  minCharge: "0",
  handlingFee: "0",
  insuranceRatePercent: "0",
  estimatedDays: "",
  isActive: true,
};

const toForm = (s: ServiceType): FormState => ({
  code: s.code,
  name: s.name,
  description: s.description ?? "",
  cargoMode: s.cargoMode,
  pricingType: s.pricingType,
  baseCharge: String(Number(s.baseCharge)),
  perKgRate: String(Number(s.perKgRate)),
  minCharge: String(Number(s.minCharge)),
  handlingFee: String(Number(s.handlingFee)),
  insuranceRatePercent: String(Number(s.insuranceRatePercent)),
  estimatedDays: s.estimatedDays == null ? "" : String(s.estimatedDays),
  isActive: s.isActive,
});

const NUMBER_KEYS = [
  "baseCharge",
  "perKgRate",
  "minCharge",
  "handlingFee",
  "insuranceRatePercent",
] as const;

export default function ServiceTypeForm({ mode, embedded = false, onSuccess }: CrudFormProps) {
  const { t } = useLang();
  const serviceTypeBasePath = useDashboardPath(SERVICE_TYPE_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const params = useParams<{ id: string }>();
  const id = mode === "edit" ? String(params?.id ?? "") : "";

  const [form, setForm] = useState<FormState>(initialForm);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  // Load service type for edit
  useEffect(() => {
    if (mode !== "edit" || !id) return;

    let cancelled = false;

    api
      .get(`/api/v1/service-types/${id}`)
      .then((res) => {
        if (cancelled) return;
        const data = toForm(res?.data?.data as ServiceType);
        setForm(data);
        setOriginal(data);
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(
              error,
              t("Failed to load service type", "Échec du chargement du type de service"),
            ),
          );
          router.push(serviceTypeBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, id, router, t, serviceTypeBasePath]);

  const validate = () => {
    const code = form.code.trim();

    if (code.length < 2 || code.length > 20) {
      return t("Code must be 2 to 20 characters", "Le code doit contenir entre 2 et 20 caractères");
    }
    if (!/^[A-Za-z0-9_-]+$/.test(code)) {
      return t(
        "Code can contain only letters, numbers, - and _",
        "Le code ne peut contenir que des lettres, des chiffres, - et _",
      );
    }
    if (form.name.trim().length < 2)
      return t("Name must be at least 2 characters", "Le nom doit contenir au moins 2 caractères");

    for (const key of NUMBER_KEYS) {
      const value = Number(form[key]);
      if (form[key].trim() === "" || Number.isNaN(value) || value < 0) {
        return t(
          "Charges and rates must be zero or more",
          "Les frais et les taux doivent être supérieurs ou égaux à zéro",
        );
      }
    }

    if (Number(form.insuranceRatePercent) > 100) {
      return t(
        "Insurance rate cannot be more than 100",
        "Le taux d'assurance ne peut pas dépasser 100",
      );
    }

    if (form.estimatedDays.trim() !== "") {
      const days = Number(form.estimatedDays);
      if (!Number.isInteger(days) || days < 1 || days > 365) {
        return t(
          "Estimated days must be a whole number from 1 to 365",
          "Le délai estimé doit être un nombre entier de 1 à 365",
        );
      }
    }

    if (form.pricingType === "FLAT" && Number(form.baseCharge) <= 0) {
      return t(
        "A flat-rate service needs a base charge greater than 0",
        "Un service à tarif fixe nécessite des frais de base supérieurs à 0",
      );
    }
    if (form.pricingType === "WEIGHT_BASED" && Number(form.perKgRate) <= 0) {
      return t(
        "A weight-based service needs a per-kg rate greater than 0",
        "Un service au poids nécessite un tarif au kg supérieur à 0",
      );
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
        const payload: Record<string, unknown> = {
          code: form.code.trim(),
          name: form.name.trim(),
          cargoMode: form.cargoMode,
          pricingType: form.pricingType,
        };

        if (form.description.trim()) payload.description = form.description.trim();
        for (const key of NUMBER_KEYS) payload[key] = Number(form[key]);
        if (form.estimatedDays.trim() !== "") {
          payload.estimatedDays = Number(form.estimatedDays);
        }

        await api.post("/api/v1/service-types", payload);
        toast.success(t("Service type created successfully", "Type de service créé avec succès"));
      } else {
        // send only what changed
        const payload: Record<string, unknown> = {};

        if (form.code.trim().toUpperCase() !== original?.code) {
          payload.code = form.code.trim();
        }
        if (form.name.trim() !== original?.name) payload.name = form.name.trim();
        if (form.description.trim() !== (original?.description ?? "")) {
          payload.description = form.description.trim();
        }
        if (form.cargoMode !== original?.cargoMode) payload.cargoMode = form.cargoMode;
        if (form.pricingType !== original?.pricingType) {
          payload.pricingType = form.pricingType;
        }
        for (const key of NUMBER_KEYS) {
          if (Number(form[key]) !== Number(original?.[key])) {
            payload[key] = Number(form[key]);
          }
        }
        if (form.estimatedDays.trim() !== (original?.estimatedDays ?? "")) {
          // empty -> null clears the value
          payload.estimatedDays =
            form.estimatedDays.trim() === "" ? null : Number(form.estimatedDays);
        }
        if (form.isActive !== original?.isActive) payload.isActive = form.isActive;

        if (Object.keys(payload).length === 0) {
          toast(t("No changes to save", "Aucune modification à enregistrer"));
          setSaving(false);
          return;
        }

        await api.patch(`/api/v1/service-types/${id}`, payload);
        toast.success(
          t("Service type updated successfully", "Type de service mis à jour avec succès"),
        );
      }

      router.push(serviceTypeBasePath);
    } catch (error: any) {
      console.error("SAVE SERVICE TYPE ERROR:", error);
      toast.error(
        errorMessage(
          error,
          t("Failed to save service type", "Échec de l'enregistrement du type de service"),
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const isFlat = form.pricingType === "FLAT";

  return (
    <FormShell
      embedded={embedded}
      mode={mode}
      eyebrow={t("Pricing", "Tarification")}
      title={
        mode === "create"
          ? t("New Service Type", "Nouveau type de service")
          : t("Edit Service Type", "Modifier le type de service")
      }
      subtitle={
        mode === "create"
          ? t(
              "Define a service and how its freight is priced.",
              "Définissez un service et la tarification de son fret.",
            )
          : t(
              "Update service details and pricing rules.",
              "Mettez à jour les détails du service et les règles de tarification.",
            )
      }
      actions={
        <Link href={serviceTypeBasePath} className={secondaryButton}>
          <ArrowLeft size={16} />
          {t("Back to list", "Retour à la liste")}
        </Link>
      }
    >
      {loading ? (
        <div className={formLoadingClass}>
          {t("Loading service type...", "Chargement du type de service...")}
        </div>
      ) : (
        <form onSubmit={submit} className={formClass}>
          <div className={formGridClass}>
            <Field
              label={t("Code *", "Code *")}
              hint={t(
                "Letters, numbers, - and _. Saved in uppercase.",
                "Lettres, chiffres, - et _. Enregistré en majuscules.",
              )}
            >
              <input
                className={inputClass}
                required
                value={form.code}
                placeholder={t("e.g. ROAD-STD", "ex. ROAD-STD")}
                onChange={(e) => set("code", e.target.value)}
              />
            </Field>

            <Field label={t("Name *", "Nom *")}>
              <input
                className={inputClass}
                required
                value={form.name}
                placeholder={t("e.g. Road Standard", "ex. Route Standard")}
                onChange={(e) => set("name", e.target.value)}
              />
            </Field>

            <div className="sm:col-span-2">
              <Field label={t("Description", "Description")}>
                <textarea
                  className={inputClass}
                  rows={2}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                />
              </Field>
            </div>

            <Field label={t("Cargo Mode *", "Mode de fret *")}>
              <select
                className={inputClass}
                value={form.cargoMode}
                onChange={(e) => set("cargoMode", e.target.value)}
              >
                {CARGO_MODE_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t("Pricing Type *", "Type de tarification *")}>
              <select
                className={inputClass}
                value={form.pricingType}
                onChange={(e) => set("pricingType", e.target.value)}
              >
                {PRICING_TYPE_OPTIONS.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label={
                isFlat ? t("Flat Charge *", "Tarif fixe *") : t("Base Charge", "Frais de base")
              }
              hint={
                isFlat
                  ? t(
                      "Fixed freight amount for every shipment.",
                      "Montant de fret fixe pour chaque expédition.",
                    )
                  : t("Added on top of the per-kg amount.", "Ajouté au montant par kg.")
              }
            >
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                value={form.baseCharge}
                onChange={(e) => set("baseCharge", e.target.value)}
              />
            </Field>

            <Field
              label={
                isFlat
                  ? t("Per-kg Rate (not used)", "Tarif au kg (non utilisé)")
                  : t("Per-kg Rate *", "Tarif au kg *")
              }
              hint={
                isFlat
                  ? t("Ignored for flat pricing.", "Ignoré pour la tarification fixe.")
                  : t("Charge for each kg.", "Frais pour chaque kg.")
              }
            >
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                disabled={isFlat}
                value={form.perKgRate}
                onChange={(e) => set("perKgRate", e.target.value)}
              />
            </Field>

            <Field
              label={t("Minimum Charge", "Frais minimum")}
              hint={t(
                "Freight is never below this amount.",
                "Le fret n'est jamais inférieur à ce montant.",
              )}
            >
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                value={form.minCharge}
                onChange={(e) => set("minCharge", e.target.value)}
              />
            </Field>

            <Field label={t("Handling Fee", "Frais de manutention")}>
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                value={form.handlingFee}
                onChange={(e) => set("handlingFee", e.target.value)}
              />
            </Field>

            <Field
              label={t("Insurance Rate (%)", "Taux d'assurance (%)")}
              hint={t("Percent of the declared value.", "Pourcentage de la valeur déclarée.")}
            >
              <input
                className={inputClass}
                type="number"
                min="0"
                max="100"
                step="0.001"
                value={form.insuranceRatePercent}
                onChange={(e) => set("insuranceRatePercent", e.target.value)}
              />
            </Field>

            <Field
              label={t("Estimated Days", "Délai estimé (jours)")}
              hint={t("Leave empty if unknown.", "Laissez vide si inconnu.")}
            >
              <input
                className={inputClass}
                type="number"
                min="1"
                max="365"
                step="1"
                value={form.estimatedDays}
                onChange={(e) => set("estimatedDays", e.target.value)}
              />
            </Field>

            {mode === "edit" && (
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300"
                  checked={form.isActive}
                  onChange={(e) => set("isActive", e.target.checked)}
                />
                {t("Active", "Actif")}
              </label>
            )}
          </div>

          <div className={formFooterClass}>
            {!embedded && (
              <Link href={serviceTypeBasePath} className={secondaryButton}>
                {t("Cancel", "Annuler")}
              </Link>
            )}
            <button type="submit" disabled={saving} className={buttonClass}>
              {saving
                ? t("Saving...", "Enregistrement...")
                : mode === "create"
                  ? t("Create Service Type", "Créer le type de service")
                  : t("Save Changes", "Enregistrer les modifications")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
