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
  formLoadingClass,
  formClass,
  formGridClass,
  formFooterClass,
} from "@/components/shared/crud-ui";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ColorDot, STATUS_SETTING_BASE_PATH, StatusSetting } from "./status-setting.shared";
import { useLang } from "../Homepages/LanguageProvider";

type FormState = {
  label: string;
  publicLabel: string;
  description: string;
  color: string;
  sortOrder: string;
  isPublicVisible: boolean;
  notifyCustomer: boolean;
  isActive: boolean;
};

const toForm = (s: StatusSetting): FormState => ({
  label: s.label,
  publicLabel: s.publicLabel ?? "",
  description: s.description ?? "",
  color: s.color ?? "",
  sortOrder: String(s.sortOrder),
  isPublicVisible: s.isPublicVisible,
  notifyCustomer: s.notifyCustomer,
  isActive: s.isActive,
});

const TEXT_KEYS = ["label", "publicLabel", "description", "color"] as const;
const BOOL_KEYS = ["isPublicVisible", "notifyCustomer", "isActive"] as const;

// Statuses cannot be created from the UI: this form is edit only.
export default function StatusSettingForm() {
  const { t } = useLang();
  const statusSettingBasePath = useDashboardPath(STATUS_SETTING_BASE_PATH);

  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = String(params?.id ?? "");

  const [form, setForm] = useState<FormState | null>(null);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [statusCode, setStatusCode] = useState("");
  const [isException, setIsException] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    api
      .get(`/api/v1/status-settings/${id}`)
      .then((res) => {
        if (cancelled) return;
        const data = res?.data?.data as StatusSetting;
        const next = toForm(data);
        setForm(next);
        setOriginal(next);
        setStatusCode(data.status);
        setIsException(data.isException);
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(error, t("Failed to load status", "Échec du chargement du statut")),
          );
          router.push(statusSettingBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, router, t, statusSettingBasePath]);

  const validate = (f: FormState) => {
    if (f.label.trim().length < 2)
      return t(
        "Label must be at least 2 characters",
        "Le libellé doit contenir au moins 2 caractères",
      );
    if (f.color.trim() && !/^#[0-9A-Fa-f]{6}$/.test(f.color.trim())) {
      return t("Color must look like #22C55E", "La couleur doit ressembler à #22C55E");
    }
    const order = Number(f.sortOrder);
    if (f.sortOrder.trim() === "" || !Number.isInteger(order) || order < 0 || order > 999) {
      return t(
        "Order must be a whole number from 0 to 999",
        "L'ordre doit être un nombre entier de 0 à 999",
      );
    }
    return "";
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!form || !original) return;

    const problem = validate(form);
    if (problem) {
      toast.error(problem);
      return;
    }

    // send only what changed
    const payload: Record<string, unknown> = {};

    for (const key of TEXT_KEYS) {
      if (form[key].trim() !== original[key]) payload[key] = form[key].trim();
    }
    if (Number(form.sortOrder) !== Number(original.sortOrder)) {
      payload.sortOrder = Number(form.sortOrder);
    }
    for (const key of BOOL_KEYS) {
      if (form[key] !== original[key]) payload[key] = form[key];
    }

    if (Object.keys(payload).length === 0) {
      toast(t("No changes to save", "Aucune modification à enregistrer"));
      return;
    }

    setSaving(true);

    try {
      await api.patch(`/api/v1/status-settings/${id}`, payload);
      toast.success(t("Status updated successfully", "Statut mis à jour avec succès"));
      router.push(statusSettingBasePath);
    } catch (error: any) {
      console.error("SAVE STATUS SETTING ERROR:", error);
      toast.error(
        errorMessage(error, t("Failed to save status", "Échec de l'enregistrement du statut")),
      );
    } finally {
      setSaving(false);
    }
  };

  const colorPreview = /^#[0-9A-Fa-f]{6}$/.test(form?.color ?? "")
    ? (form?.color as string)
    : "#CBD5E1";

  return (
    <FormShell
      mode="edit"
      eyebrow={t("Settings", "Paramètres")}
      title={t("Edit Status", "Modifier le statut")}
      subtitle={
        statusCode
          ? t(
              `System status: ${statusCode}${isException ? " (exception)" : ""}`,
              `Statut système : ${statusCode}${isException ? " (exception)" : ""}`,
            )
          : ""
      }
      actions={
        <Link href={statusSettingBasePath} className={secondaryButton}>
          <ArrowLeft size={16} />
          {t("Back to list", "Retour à la liste")}
        </Link>
      }
    >
      {loading || !form ? (
        <div className={formLoadingClass}>{t("Loading status...", "Chargement du statut...")}</div>
      ) : (
        <form onSubmit={submit} className={formClass}>
          <div className={formGridClass}>
            <Field
              label={t("Label *", "Libellé *")}
              hint={t("Shown to staff.", "Affiché au personnel.")}
            >
              <input
                className={inputClass}
                required
                value={form.label}
                onChange={(e) => set("label", e.target.value)}
              />
            </Field>

            <Field
              label={t("Public Label", "Libellé public")}
              hint={t(
                "Shown to customers. Empty uses the label.",
                "Affiché aux clients. Vide = utiliser le libellé.",
              )}
            >
              <input
                className={inputClass}
                value={form.publicLabel}
                onChange={(e) => set("publicLabel", e.target.value)}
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

            <Field
              label={t("Color", "Couleur")}
              hint={t("Hex color, e.g. #22C55E.", "Couleur hexadécimale, ex. #22C55E.")}
            >
              <div className="flex gap-2">
                <input
                  type="color"
                  className="mt-1.5 h-[42px] w-14 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                  value={colorPreview}
                  onChange={(e) => set("color", e.target.value.toUpperCase())}
                />
                <input
                  className={inputClass}
                  value={form.color}
                  placeholder="#22C55E"
                  onChange={(e) => set("color", e.target.value)}
                />
              </div>
            </Field>

            <Field
              label={t("Order *", "Ordre *")}
              hint={t(
                "Lower numbers come first.",
                "Les plus petits numéros apparaissent en premier.",
              )}
            >
              <input
                className={inputClass}
                type="number"
                min="0"
                max="999"
                step="1"
                value={form.sortOrder}
                onChange={(e) => set("sortOrder", e.target.value)}
              />
            </Field>

            <div className="flex flex-col gap-3 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300"
                  checked={form.isPublicVisible}
                  onChange={(e) => set("isPublicVisible", e.target.checked)}
                />
                {t("Show on the public tracking page", "Afficher sur la page de suivi publique")}
              </label>

              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300"
                  checked={form.notifyCustomer}
                  onChange={(e) => set("notifyCustomer", e.target.checked)}
                />
                {t(
                  "Notify the customer when a shipment reaches this status",
                  "Notifier le client lorsqu'une expédition atteint ce statut",
                )}
              </label>

              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300"
                  checked={form.isActive}
                  onChange={(e) => set("isActive", e.target.checked)}
                />
                {t("Active", "Actif")}
              </label>
            </div>
          </div>

          <p className="mt-5 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
            {t("Preview:", "Aperçu :")} <ColorDot color={colorPreview} />
            <strong>{form.publicLabel.trim() || form.label}</strong>
          </p>

          <div className={formFooterClass}>
            <Link href={statusSettingBasePath} className={secondaryButton}>
              {t("Cancel", "Annuler")}
            </Link>
            <button type="submit" disabled={saving} className={buttonClass}>
              {saving
                ? t("Saving...", "Enregistrement...")
                : t("Save Changes", "Enregistrer les modifications")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
