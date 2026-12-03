"use client";

import {
  Field,
  buttonClass,
  errorMessage,
  inputClass,
  secondaryButton,
} from "@/components/shared/crud-ui";
import api from "@/lib/axios";
import {
  BRANCH_BASE_PATH,
  BRANCH_TYPE_OPTIONS,
  type Branch,
} from "./branch.shared";

import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
} from "lucide-react";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { useLang } from "../Homepages/LanguageProvider";

type FormState = {
  code: string;
  name: string;
  type: string;
  country: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  contactPerson: string;
  isActive: boolean;
};

type BranchFormProps = {
  mode: "create" | "edit";
  onSuccess?: () => void | Promise<void>;
};

const initialForm: FormState = {
  code: "",
  name: "",
  type: "BRANCH",
  country: "",
  city: "",
  address: "",
  phone: "",
  email: "",
  contactPerson: "",
  isActive: true,
};

const TEXT_KEYS = [
  "name",
  "country",
  "city",
  "address",
  "phone",
  "email",
  "contactPerson",
] as const;

const toForm = (branch: Branch): FormState => ({
  code: branch.code,
  name: branch.name,
  type: branch.type,
  country: branch.country,
  city: branch.city,
  address: branch.address ?? "",
  phone: branch.phone ?? "",
  email: branch.email ?? "",
  contactPerson: branch.contactPerson ?? "",
  isActive: branch.isActive,
});

export default function BranchForm({ mode, onSuccess }: BranchFormProps) {
  const { t } = useLang();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const basePath = "/dashboard";
  // list path of the signed-in role (BRANCH_BASE_PATH is only the default)
  const branchListPath = basePath ? `${basePath}/branches` : BRANCH_BASE_PATH;
  const id = mode === "edit" ? String(params?.id ?? "") : "";
  const isEdit = mode === "edit";

  const [form, setForm] = useState<FormState>(initialForm);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    if (!isEdit || !id) return;

    let cancelled = false;

    const loadBranch = async () => {
      setLoading(true);

      try {
        const res = await api.get(`/api/v1/branches/${id}`);
        const branch = res?.data?.data as Branch;

        if (!branch) {
          throw new Error("Branch data not found");
        }

        if (cancelled) return;

        const data = toForm(branch);
        setForm(data);
        setOriginal(data);
      } catch (error: any) {
        if (!cancelled) {
          toast.error(
            errorMessage(
              error,
              t("Failed to load branch", "Échec du chargement de l'agence"),
            ),
          );
          router.push(branchListPath);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadBranch();

    return () => {
      cancelled = true;
    };
  }, [isEdit, id, router, t, branchListPath]);

  const validate = () => {
    const code = form.code.trim();

    if (code.length < 2 || code.length > 20) {
      return t(
        "Code must be 2 to 20 characters",
        "Le code doit contenir entre 2 et 20 caractères",
      );
    }

    if (!/^[A-Za-z0-9_-]+$/.test(code)) {
      return t(
        "Code can contain only letters, numbers, - and _",
        "Le code ne peut contenir que des lettres, des chiffres, - et _",
      );
    }

    if (form.name.trim().length < 2) {
      return t(
        "Name must be at least 2 characters",
        "Le nom doit contenir au moins 2 caractères",
      );
    }

    if (form.country.trim().length < 2) {
      return t("Country is required", "Le pays est obligatoire");
    }

    if (form.city.trim().length < 2) {
      return t("City is required", "La ville est obligatoire");
    }

    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      return t("Invalid email address", "Adresse e-mail invalide");
    }

    return "";
  };

  const resetForm = () => {
    setForm(isEdit && original ? original : initialForm);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const problem = validate();

    if (problem) {
      toast.error(problem);
      return;
    }

    setSaving(true);

    try {
      if (!isEdit) {
        const payload: Record<string, unknown> = {
          code: form.code.trim(),
          type: form.type,
        };

        for (const key of TEXT_KEYS) {
          const value = form[key].trim();
          if (value) payload[key] = value;
        }

        await api.post("/api/v1/branches", payload);

        toast.success(
          t("Branch created successfully", "Agence créée avec succès"),
        );

        setForm(initialForm);
        await onSuccess?.();
      } else {
        const payload: Record<string, unknown> = {};

        if (form.code.trim().toUpperCase() !== original?.code) {
          payload.code = form.code.trim();
        }

        if (form.type !== original?.type) {
          payload.type = form.type;
        }

        if (form.isActive !== original?.isActive) {
          payload.isActive = form.isActive;
        }

        for (const key of TEXT_KEYS) {
          if (form[key].trim() !== (original?.[key] ?? "")) {
            payload[key] = form[key].trim();
          }
        }

        if (Object.keys(payload).length === 0) {
          toast(t("No changes to save", "Aucune modification à enregistrer"));
          return;
        }

        await api.patch(`/api/v1/branches/${id}`, payload);

        toast.success(
          t("Branch updated successfully", "Agence mise à jour avec succès"),
        );

        router.push(branchListPath);
        router.refresh();
      }
    } catch (error: any) {
      console.error("SAVE BRANCH ERROR:", error);

      toast.error(
        errorMessage(
          error,
          isEdit
            ? t("Failed to update branch", "Échec de la mise à jour")
            : t("Failed to create branch", "Échec de la création"),
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-52 w-full items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
          <RefreshCw size={19} className="animate-spin text-blue-600" />
          {t("Loading branch details...", "Chargement des détails...")}
        </div>
      </div>
    );
  }

  return (
    <section className="max-w-7xl mx-auto m-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.045)]">
      {/* Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#142D5B] via-[#1D4380] to-[#2563A6] px-5 py-5 sm:px-7">
        <div className="pointer-events-none absolute -right-10 -top-20 h-48 w-48 rounded-full border-[28px] border-white/5" />

        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white">
              {isEdit ? <Building2 size={23} /> : <Plus size={24} />}
            </div>

            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-100">
                {t("BRANCH MANAGEMENT", "GESTION DES AGENCES")}
              </p>

              <h2 className="text-xl font-bold text-white">
                {isEdit
                  ? t("Edit Branch", "Modifier l'agence")
                  : t("Create New Branch", "Créer une nouvelle agence")}
              </h2>

              <p className="mt-1 text-xs text-blue-100/80">
                {isEdit
                  ? t(
                      "Update branch information and settings.",
                      "Mettez à jour les informations et paramètres de l'agence.",
                    )
                  : t(
                      "Add a new branch, hub or warehouse to your network.",
                      "Ajoutez une agence, un centre ou un entrepôt à votre réseau.",
                    )}
              </p>
            </div>
          </div>

          {isEdit && (
            <Link
              href={branchListPath}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <ArrowLeft size={16} />
              {t("Back to list", "Retour à la liste")}
            </Link>
          )}
        </div>
      </div>

      <form onSubmit={submit} className="p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-2 border-b border-slate-100 pb-3">
          <div className="h-5 w-1 rounded-full bg-blue-600" />
          <h3 className="text-sm font-bold text-slate-800">
            {t("Branch Information", "Informations sur l'agence")}
          </h3>
        </div>

        {/* Four fields per row on desktop */}
        <div className="grid w-full grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
          <Field
            label={t("Branch Code *", "Code de l'agence *")}
            hint={t(
              "Letters, numbers, - and _. Saved in uppercase.",
              "Lettres, chiffres, - et _. Enregistré en majuscules.",
            )}
          >
            <input
              className={inputClass}
              required
              maxLength={20}
              value={form.code}
              placeholder="ex. DLA-01"
              onChange={(e) => set("code", e.target.value)}
            />
          </Field>

          <Field label={t("Branch Type *", "Type d'agence *")}>
            <select
              className={inputClass}
              value={form.type}
              onChange={(e) => set("type", e.target.value)}
            >
              {BRANCH_TYPE_OPTIONS.map((type) => (
                <option key={type} value={type}>
                  {
                    {
                      BRANCH: t("Branch", "Agence"),
                      HUB: t("Hub (sorting centre)", "Hub (centre de tri)"),
                      WAREHOUSE: t("Warehouse", "Entrepôt"),
                    }[type]
                  }
                </option>
              ))}
            </select>
          </Field>

          <Field label={t("Branch Name *", "Nom de l'agence *")}>
            <input
              className={inputClass}
              required
              value={form.name}
              placeholder={t("e.g. Kaloum Port", "Ex. Agence principale")}
              onChange={(e) => set("name", e.target.value)}
            />
          </Field>

          <Field label={t("Country *", "Pays *")}>
            <input
              className={inputClass}
              required
              value={form.country}
              placeholder={t("Enter country", "Saisir le pays")}
              onChange={(e) => set("country", e.target.value)}
            />
          </Field>

          <Field label={t("City *", "Ville *")}>
            <input
              className={inputClass}
              required
              value={form.city}
              placeholder={t("Enter city", "Saisir la ville")}
              onChange={(e) => set("city", e.target.value)}
            />
          </Field>

          <Field label={t("Address", "Adresse")}>
            <input
              className={inputClass}
              value={form.address}
              placeholder={t("Full address", "Adresse complète")}
              onChange={(e) => set("address", e.target.value)}
            />
          </Field>

          <Field label={t("Phone Number", "Numéro de téléphone")}>
            <input
              className={inputClass}
              type="tel"
              value={form.phone}
              placeholder="+224 6XX XX XX XX"
              onChange={(e) => set("phone", e.target.value)}
            />
          </Field>

          <Field label={t("Email Address", "Adresse e-mail")}>
            <input
              className={inputClass}
              type="email"
              value={form.email}
              placeholder="kipeloginter@gmail.com"
              onChange={(e) => set("email", e.target.value)}
            />
          </Field>

          <Field label={t("Contact Person", "Personne à contacter")}>
            <input
              className={inputClass}
              value={form.contactPerson}
              placeholder={t("Contact person name", "Nom du contact")}
              onChange={(e) => set("contactPerson", e.target.value)}
            />
          </Field>
        </div>

        {isEdit && (
          <div className="mt-7 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                  <CheckCircle2 size={20} />
                </div>

                <div>
                  <p className="text-sm font-bold text-slate-800">
                    {t("Branch Status", "Statut de l'agence")}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {t(
                      "Control whether this branch is active.",
                      "Définissez si cette agence est active.",
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-bold ${
                    form.isActive ? "text-emerald-600" : "text-slate-500"
                  }`}
                >
                  {form.isActive
                    ? t("Active", "Actif")
                    : t("Inactive", "Inactif")}
                </span>

                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={form.isActive}
                  onChange={(e) => set("isActive", e.target.checked)}
                />

                <span
                  className={`relative h-6 w-11 rounded-full transition ${
                    form.isActive ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${
                      form.isActive ? "left-6" : "left-1"
                    }`}
                  />
                </span>
              </div>
            </label>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-400">
            * {t("Required fields", "Champs obligatoires")}
          </p>

          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <button
              type="button"
              onClick={resetForm}
              disabled={saving}
              className={secondaryButton}
            >
              <RotateCcw size={15} />
              {t("Reset", "Réinitialiser")}
            </button>

            {isEdit && (
              <Link href={`${basePath}/branches`} className={secondaryButton}>
                {t("Cancel", "Annuler")}
              </Link>
            )}

            <button
              type="submit"
              disabled={saving}
              className={`${buttonClass} justify-center rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 shadow-lg shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700`}
            >
              {saving ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}

              {saving
                ? t("Saving...", "Enregistrement...")
                : isEdit
                  ? t("Save Changes", "Enregistrer les modifications")
                  : t("Create Branch", "Créer l'agence")}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
