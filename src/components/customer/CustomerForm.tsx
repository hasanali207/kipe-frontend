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
import { CUSTOMER_BASE_PATH, Customer } from "./customer.shared";
import { useLang } from "../Homepages/LanguageProvider";

type FormState = {
  name: string;
  companyName: string;
  phone: string;
  whatsapp: string;
  email: string;
  country: string;
  city: string;
  address: string;
  notes: string;
  isFrequent: boolean;
  isActive: boolean;
};

const initialForm: FormState = {
  name: "",
  companyName: "",
  phone: "",
  whatsapp: "",
  email: "",
  country: "",
  city: "",
  address: "",
  notes: "",
  isFrequent: false,
  isActive: true,
};

const toForm = (customer: Customer): FormState => ({
  name: customer.name,
  companyName: customer.companyName ?? "",
  phone: customer.phone,
  whatsapp: customer.whatsapp ?? "",
  email: customer.email ?? "",
  country: customer.country ?? "",
  city: customer.city ?? "",
  address: customer.address ?? "",
  notes: customer.notes ?? "",
  isFrequent: customer.isFrequent,
  isActive: customer.isActive,
});

const TEXT_KEYS = [
  "name",
  "companyName",
  "phone",
  "whatsapp",
  "email",
  "country",
  "city",
  "address",
  "notes",
] as const;

export default function CustomerForm({ mode, embedded = false, onSuccess }: CrudFormProps) {
  const { t } = useLang();
  const customerBasePath = useDashboardPath(CUSTOMER_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const params = useParams<{ id: string }>();
  const id = mode === "edit" ? String(params?.id ?? "") : "";

  const [form, setForm] = useState<FormState>(initialForm);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [customerNumber, setCustomerNumber] = useState("");
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  // Load customer for edit
  useEffect(() => {
    if (mode !== "edit" || !id) return;

    let cancelled = false;

    api
      .get(`/api/v1/customers/${id}`)
      .then((res) => {
        if (cancelled) return;
        const customer = res?.data?.data as Customer;
        const data = toForm(customer);
        setForm(data);
        setOriginal(data);
        setCustomerNumber(customer.customerNumber);
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(error, t("Failed to load customer", "Échec du chargement du client")),
          );
          router.push(customerBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, id, router, t, customerBasePath]);

  const validate = () => {
    if (form.name.trim().length < 2)
      return t("Name must be at least 2 characters", "Le nom doit contenir au moins 2 caractères");
    if (form.phone.trim().length < 5)
      return t("Enter a valid phone number", "Saisissez un numéro de téléphone valide");
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      return t("Invalid email address", "Adresse e-mail invalide");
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
          isFrequent: form.isFrequent,
        };

        for (const key of TEXT_KEYS) {
          const value = form[key].trim();
          if (value) payload[key] = value;
        }

        await api.post("/api/v1/customers", payload);
        toast.success(t("Customer created successfully", "Client créé avec succès"));
      } else {
        // send only what changed
        const payload: Record<string, unknown> = {};

        for (const key of TEXT_KEYS) {
          if (form[key].trim() !== (original?.[key] ?? "")) {
            payload[key] = form[key].trim();
          }
        }
        if (form.isFrequent !== original?.isFrequent) {
          payload.isFrequent = form.isFrequent;
        }
        if (form.isActive !== original?.isActive) {
          payload.isActive = form.isActive;
        }

        if (Object.keys(payload).length === 0) {
          toast(t("No changes to save", "Aucune modification à enregistrer"));
          setSaving(false);
          return;
        }

        await api.patch(`/api/v1/customers/${id}`, payload);
        toast.success(t("Customer updated successfully", "Client mis à jour avec succès"));
      }

      router.push(customerBasePath);
    } catch (error: any) {
      console.error("SAVE CUSTOMER ERROR:", error);
      toast.error(
        errorMessage(error, t("Failed to save customer", "Échec de l'enregistrement du client")),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormShell
      embedded={embedded}
      mode={mode}
      eyebrow={t("Customers", "Clients")}
      title={
        mode === "create"
          ? t("New Customer", "Nouveau client")
          : t("Edit Customer", "Modifier le client")
      }
      subtitle={
        mode === "create"
          ? t(
              "Add a sender or receiver profile. The customer number is generated automatically.",
              "Ajoutez un profil d'expéditeur ou de destinataire. Le numéro de client est généré automatiquement.",
            )
          : customerNumber
            ? t(`Customer number: ${customerNumber}`, `Numéro de client : ${customerNumber}`)
            : t("Update customer details.", "Mettez à jour les détails du client.")
      }
      actions={
        <Link href={customerBasePath} className={secondaryButton}>
          <ArrowLeft size={16} />
          {t("Back to list", "Retour à la liste")}
        </Link>
      }
    >
      {loading ? (
        <div className={formLoadingClass}>
          {t("Loading customer...", "Chargement du client...")}
        </div>
      ) : (
        <form onSubmit={submit} className={formClass}>
          <div className={formGridClass}>
            <Field label={t("Name *", "Nom *")}>
              <input
                className={inputClass}
                required
                value={form.name}
                placeholder={t("e.g. Abdul Karim", "ex. Abdul Karim")}
                onChange={(e) => set("name", e.target.value)}
              />
            </Field>

            <Field label={t("Company Name", "Nom de l'entreprise")}>
              <input
                className={inputClass}
                value={form.companyName}
                onChange={(e) => set("companyName", e.target.value)}
              />
            </Field>

            <Field label={t("Phone *", "Téléphone *")}>
              <input
                className={inputClass}
                required
                value={form.phone}
                placeholder="e.g. +8801711000001"
                onChange={(e) => set("phone", e.target.value)}
              />
            </Field>

            <Field label="WhatsApp">
              <input
                className={inputClass}
                value={form.whatsapp}
                onChange={(e) => set("whatsapp", e.target.value)}
              />
            </Field>

            <div className="sm:col-span-2">
              <Field
                label={t("Email", "E-mail")}
                hint={t("Saved in lowercase.", "Enregistré en minuscules.")}
              >
                <input
                  className={inputClass}
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                />
              </Field>
            </div>

            <Field label={t("Country", "Pays")}>
              <input
                className={inputClass}
                value={form.country}
                onChange={(e) => set("country", e.target.value)}
              />
            </Field>

            <Field label={t("City", "Ville")}>
              <input
                className={inputClass}
                value={form.city}
                onChange={(e) => set("city", e.target.value)}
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

            <div className="sm:col-span-2">
              <Field label={t("Notes", "Notes")}>
                <textarea
                  className={inputClass}
                  rows={3}
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                />
              </Field>
            </div>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300"
                checked={form.isFrequent}
                onChange={(e) => set("isFrequent", e.target.checked)}
              />
              {t("Frequent customer", "Client régulier")}
            </label>

            {mode === "edit" && (
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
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
              <Link href={customerBasePath} className={secondaryButton}>
                {t("Cancel", "Annuler")}
              </Link>
            )}
            <button type="submit" disabled={saving} className={buttonClass}>
              {saving
                ? t("Saving...", "Enregistrement...")
                : mode === "create"
                  ? t("Create Customer", "Créer le client")
                  : t("Save Changes", "Enregistrer les modifications")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
