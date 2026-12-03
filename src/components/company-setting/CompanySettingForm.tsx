"use client";

import api from "@/lib/axios";
import {
  Field,
  buttonClass,
  errorMessage,
  inputClass,
  FormShell,
  formLoadingClass,
  sectionClass,
  formFooterClass,
} from "@/components/shared/crud-ui";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useLang } from "../Homepages/LanguageProvider";

type CompanySetting = {
  companyName: string;
  logoUrl?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  website?: string | null;
  defaultCurrency: string;
  trackingPrefix: string;
  invoicePrefix: string;
  paymentPrefix: string;
  customerPrefix: string;
  trackingTitle?: string | null;
  trackingSubtitle?: string | null;
  trackingPrimaryColor?: string | null;
  trackingFooterText?: string | null;
  retentionDays?: number | null;
};

type FormState = {
  companyName: string;
  logoUrl: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  defaultCurrency: string;
  trackingPrefix: string;
  invoicePrefix: string;
  paymentPrefix: string;
  customerPrefix: string;
  trackingTitle: string;
  trackingSubtitle: string;
  trackingPrimaryColor: string;
  trackingFooterText: string;
  retentionDays: string;
};

const toForm = (s: CompanySetting): FormState => ({
  companyName: s.companyName ?? "",
  logoUrl: s.logoUrl ?? "",
  email: s.email ?? "",
  phone: s.phone ?? "",
  address: s.address ?? "",
  website: s.website ?? "",
  defaultCurrency: s.defaultCurrency ?? "",
  trackingPrefix: s.trackingPrefix ?? "",
  invoicePrefix: s.invoicePrefix ?? "",
  paymentPrefix: s.paymentPrefix ?? "",
  customerPrefix: s.customerPrefix ?? "",
  trackingTitle: s.trackingTitle ?? "",
  trackingSubtitle: s.trackingSubtitle ?? "",
  trackingPrimaryColor: s.trackingPrimaryColor ?? "",
  trackingFooterText: s.trackingFooterText ?? "",
  retentionDays: s.retentionDays == null ? "" : String(s.retentionDays),
});

// text keys compared after trim (uppercase fields are compared uppercase)
const TEXT_KEYS = [
  "companyName",
  "logoUrl",
  "email",
  "phone",
  "address",
  "website",
  "trackingTitle",
  "trackingSubtitle",
  "trackingPrimaryColor",
  "trackingFooterText",
] as const;

const UPPER_KEYS = [
  "defaultCurrency",
  "trackingPrefix",
  "invoicePrefix",
  "paymentPrefix",
  "customerPrefix",
] as const;

export default function CompanySettingForm() {
  const { t } = useLang();

  const [form, setForm] = useState<FormState | null>(null);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  useEffect(() => {
    let cancelled = false;

    api
      .get("/api/v1/company-settings")
      .then((res) => {
        if (cancelled) return;
        const data = toForm(res?.data?.data as CompanySetting);
        setForm(data);
        setOriginal(data);
      })
      .catch((error: any) =>
        toast.error(
          errorMessage(
            error,
            t(
              "Failed to load company settings",
              "Échec du chargement des paramètres de l'entreprise",
            ),
          ),
        ),
      )
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [t]);

  const validate = (f: FormState) => {
    if (f.companyName.trim().length < 2)
      return t("Company name is required", "Le nom de l'entreprise est obligatoire");
    if (!/^[A-Za-z]{3}$/.test(f.defaultCurrency.trim())) {
      return t(
        "Currency must be a 3-letter code, e.g. USD",
        "La devise doit être un code de 3 lettres, ex. USD",
      );
    }
    for (const key of UPPER_KEYS.slice(1)) {
      if (!/^[A-Za-z0-9]{2,10}$/.test(f[key].trim())) {
        return t(
          "Prefixes must be 2 to 10 letters or numbers",
          "Les préfixes doivent contenir 2 à 10 lettres ou chiffres",
        );
      }
    }
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) {
      return t("Invalid email address", "Adresse e-mail invalide");
    }
    if (f.trackingPrimaryColor.trim() && !/^#[0-9A-Fa-f]{6}$/.test(f.trackingPrimaryColor.trim())) {
      return t(
        "Brand color must look like #1D4ED8",
        "La couleur de marque doit ressembler à #1D4ED8",
      );
    }
    if (f.retentionDays.trim() !== "") {
      const days = Number(f.retentionDays);
      if (!Number.isInteger(days) || days < 30 || days > 3650) {
        return t(
          "Retention days must be a whole number from 30 to 3650",
          "La durée de conservation doit être un nombre entier de 30 à 3650",
        );
      }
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
    for (const key of UPPER_KEYS) {
      if (form[key].trim().toUpperCase() !== original[key]) {
        payload[key] = form[key].trim();
      }
    }
    if (form.retentionDays.trim() !== original.retentionDays) {
      payload.retentionDays = form.retentionDays.trim() === "" ? null : Number(form.retentionDays);
    }

    if (Object.keys(payload).length === 0) {
      toast(t("No changes to save", "Aucune modification à enregistrer"));
      return;
    }

    setSaving(true);

    try {
      const res = await api.patch("/api/v1/company-settings", payload);
      const data = toForm(res?.data?.data as CompanySetting);
      setForm(data);
      setOriginal(data);
      toast.success(t("Company settings saved", "Paramètres de l'entreprise enregistrés"));
    } catch (error: any) {
      console.error("SAVE COMPANY SETTING ERROR:", error);
      toast.error(
        errorMessage(
          error,
          t(
            "Failed to save company settings",
            "Échec de l'enregistrement des paramètres de l'entreprise",
          ),
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const brand = /^#[0-9A-Fa-f]{6}$/.test(form?.trackingPrimaryColor ?? "")
    ? (form?.trackingPrimaryColor as string)
    : "#1D4ED8";

  return (
    <FormShell
      mode="edit"
      eyebrow={t("Settings", "Paramètres")}
      title={t("Company Settings", "Paramètres de l'entreprise")}
      subtitle={t(
        "Company profile, number prefixes and the public tracking page branding. Only the owner can save changes.",
        "Profil de l'entreprise, préfixes de numérotation et image de marque de la page de suivi publique. Seul le propriétaire peut enregistrer les modifications.",
      )}
    >
      {loading || !form ? (
        <div className={formLoadingClass}>
          {t("Loading company settings...", "Chargement des paramètres de l'entreprise...")}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          {/* Profile */}
          <div className={sectionClass}>
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
              {t("Company Profile", "Profil de l'entreprise")}
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label={t("Company Name *", "Nom de l'entreprise *")}>
                <input
                  className={inputClass}
                  required
                  value={form.companyName}
                  onChange={(e) => set("companyName", e.target.value)}
                />
              </Field>

              <Field
                label={t("Default Currency *", "Devise par défaut *")}
                hint={t(
                  "3-letter code, e.g. USD. Saved in uppercase.",
                  "Code de 3 lettres, ex. USD. Enregistré en majuscules.",
                )}
              >
                <input
                  className={inputClass}
                  maxLength={3}
                  value={form.defaultCurrency}
                  onChange={(e) => set("defaultCurrency", e.target.value)}
                />
              </Field>

              <Field label={t("Email", "E-mail")}>
                <input
                  className={inputClass}
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                />
              </Field>

              <Field label={t("Phone", "Téléphone")}>
                <input
                  className={inputClass}
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                />
              </Field>

              <div className="sm:col-span-2">
                <Field label={t("Address", "Adresse")}>
                  <input
                    className={inputClass}
                    value={form.address}
                    onChange={(e) => set("address", e.target.value)}
                  />
                </Field>
              </div>

              <Field label={t("Website", "Site web")}>
                <input
                  className={inputClass}
                  placeholder="https://..."
                  value={form.website}
                  onChange={(e) => set("website", e.target.value)}
                />
              </Field>

              <Field
                label={t("Logo URL", "URL du logo")}
                hint={t(
                  "Link to the logo image shown on the tracking page and labels.",
                  "Lien vers l'image du logo affichée sur la page de suivi et les étiquettes.",
                )}
              >
                <input
                  className={inputClass}
                  placeholder="https://..."
                  value={form.logoUrl}
                  onChange={(e) => set("logoUrl", e.target.value)}
                />
              </Field>
            </div>
          </div>

          {/* Prefixes */}
          <div className={sectionClass}>
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
              {t("Number Prefixes", "Préfixes de numérotation")}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {t(
                "Changing a prefix only affects numbers created after the change.",
                "La modification d'un préfixe ne concerne que les numéros créés après le changement.",
              )}
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label={t("Tracking", "Suivi")}>
                <input
                  className={inputClass}
                  maxLength={10}
                  value={form.trackingPrefix}
                  onChange={(e) => set("trackingPrefix", e.target.value)}
                />
              </Field>
              <Field label={t("Invoice", "Facture")}>
                <input
                  className={inputClass}
                  maxLength={10}
                  value={form.invoicePrefix}
                  onChange={(e) => set("invoicePrefix", e.target.value)}
                />
              </Field>
              <Field label={t("Payment", "Paiement")}>
                <input
                  className={inputClass}
                  maxLength={10}
                  value={form.paymentPrefix}
                  onChange={(e) => set("paymentPrefix", e.target.value)}
                />
              </Field>
              <Field label={t("Customer", "Client")}>
                <input
                  className={inputClass}
                  maxLength={10}
                  value={form.customerPrefix}
                  onChange={(e) => set("customerPrefix", e.target.value)}
                />
              </Field>
            </div>
          </div>

          {/* Tracking branding */}
          <div className={sectionClass}>
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
              {t("Tracking Page Branding", "Image de marque de la page de suivi")}
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label={t("Title", "Titre")}>
                <input
                  className={inputClass}
                  value={form.trackingTitle}
                  onChange={(e) => set("trackingTitle", e.target.value)}
                />
              </Field>

              <Field
                label={t("Brand Color", "Couleur de marque")}
                hint={t(
                  "Hex color, e.g. #1D4ED8. Leave empty for the default.",
                  "Couleur hexadécimale, ex. #1D4ED8. Laissez vide pour la valeur par défaut.",
                )}
              >
                <div className="flex gap-2">
                  <input
                    type="color"
                    className="mt-1.5 h-[42px] w-14 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                    value={brand}
                    onChange={(e) => set("trackingPrimaryColor", e.target.value.toUpperCase())}
                  />
                  <input
                    className={inputClass}
                    value={form.trackingPrimaryColor}
                    placeholder="#1D4ED8"
                    onChange={(e) => set("trackingPrimaryColor", e.target.value)}
                  />
                </div>
              </Field>

              <div className="sm:col-span-2">
                <Field label={t("Subtitle", "Sous-titre")}>
                  <input
                    className={inputClass}
                    value={form.trackingSubtitle}
                    onChange={(e) => set("trackingSubtitle", e.target.value)}
                  />
                </Field>
              </div>

              <div className="sm:col-span-2">
                <Field label={t("Footer Text", "Texte du pied de page")}>
                  <input
                    className={inputClass}
                    value={form.trackingFooterText}
                    onChange={(e) => set("trackingFooterText", e.target.value)}
                  />
                </Field>
              </div>
            </div>

            {/* Live preview */}
            <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
              <div
                className="px-4 py-3 text-sm font-semibold text-white"
                style={{ backgroundColor: brand }}
              >
                {form.companyName || t("Company name", "Nom de l'entreprise")}
              </div>
              <div className="space-y-1 bg-white p-4">
                <p className="font-bold text-slate-900">
                  {form.trackingTitle || t("Track your shipment", "Suivez votre expédition")}
                </p>
                <p className="text-sm text-slate-500">{form.trackingSubtitle}</p>
                <p className="pt-2 text-xs text-slate-400">{form.trackingFooterText}</p>
              </div>
            </div>
          </div>

          {/* Retention */}
          <div className={sectionClass}>
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
              {t("Data Retention", "Conservation des données")}
            </h2>

            <div className="mt-4 max-w-xs">
              <Field
                label={t("Retention (days)", "Conservation (jours)")}
                hint={t(
                  "30 to 3650. Leave empty to keep data forever.",
                  "30 à 3650. Laissez vide pour conserver les données indéfiniment.",
                )}
              >
                <input
                  className={inputClass}
                  type="number"
                  min="30"
                  max="3650"
                  step="1"
                  value={form.retentionDays}
                  onChange={(e) => set("retentionDays", e.target.value)}
                />
              </Field>
            </div>
          </div>

          <div className={formFooterClass}>
            <button type="submit" disabled={saving} className={buttonClass}>
              {saving
                ? t("Saving...", "Enregistrement...")
                : t("Save Settings", "Enregistrer les paramètres")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
