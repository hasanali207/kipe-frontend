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
  formFooterClass,
} from "@/components/shared/crud-ui";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import useBranchOptions from "./useBranchOptions";
import { WAREHOUSE_LOCATION_BASE_PATH, WarehouseLocation } from "./warehouse-location.shared";
import { useLang } from "../Homepages/LanguageProvider";

type FormState = {
  branchId: string;
  code: string;
  description: string;
  isActive: boolean;
};

const initialForm: FormState = {
  branchId: "",
  code: "",
  description: "",
  isActive: true,
};

export default function WarehouseLocationForm({
  mode,
  embedded = false,
  onSuccess,
}: CrudFormProps) {
  const { t } = useLang();
  const warehouseLocationBasePath = useDashboardPath(WAREHOUSE_LOCATION_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const params = useParams<{ id: string }>();
  const id = mode === "edit" ? String(params?.id ?? "") : "";

  const { branches, loading: branchesLoading } = useBranchOptions(true);

  const [form, setForm] = useState<FormState>(initialForm);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [branchLabel, setBranchLabel] = useState("");
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  // Load location for edit
  useEffect(() => {
    if (mode !== "edit" || !id) return;

    let cancelled = false;

    api
      .get(`/api/v1/warehouse-locations/${id}`)
      .then((res) => {
        if (cancelled) return;

        const data = res?.data?.data as WarehouseLocation;
        const next: FormState = {
          branchId: data.branchId,
          code: data.code,
          description: data.description ?? "",
          isActive: data.isActive,
        };

        setForm(next);
        setOriginal(next);
        setBranchLabel(data.branch ? `${data.branch.name} (${data.branch.code})` : "");
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(
              error,
              t("Failed to load location", "Échec du chargement de l'emplacement"),
            ),
          );
          router.push(warehouseLocationBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, id, router, t, warehouseLocationBasePath]);

  const validate = () => {
    const code = form.code.trim();

    if (mode === "create" && !form.branchId) return t("Select a branch", "Sélectionnez une agence");
    if (!code) return t("Location code is required", "Le code de l'emplacement est obligatoire");
    if (code.length > 30)
      return t(
        "Code must be at most 30 characters",
        "Le code doit contenir au maximum 30 caractères",
      );
    if (!/^[A-Za-z0-9_-]+$/.test(code)) {
      return t(
        "Code can contain only letters, numbers, - and _",
        "Le code ne peut contenir que des lettres, des chiffres, - et _",
      );
    }
    if (form.description.trim().length > 255) {
      return t(
        "Description must be at most 255 characters",
        "La description doit contenir au maximum 255 caractères",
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
          branchId: form.branchId,
          code: form.code.trim(),
        };

        if (form.description.trim()) {
          payload.description = form.description.trim();
        }

        await api.post("/api/v1/warehouse-locations", payload);
        toast.success(t("Location created successfully", "Emplacement créé avec succès"));
      } else {
        // send only what changed (branch cannot be changed)
        const payload: Record<string, unknown> = {};

        if (form.code.trim().toUpperCase() !== original?.code) {
          payload.code = form.code.trim();
        }
        if (form.description.trim() !== (original?.description ?? "")) {
          payload.description = form.description.trim();
        }
        if (form.isActive !== original?.isActive) {
          payload.isActive = form.isActive;
        }

        if (Object.keys(payload).length === 0) {
          toast(t("No changes to save", "Aucune modification à enregistrer"));
          setSaving(false);
          return;
        }

        await api.patch(`/api/v1/warehouse-locations/${id}`, payload);
        toast.success(t("Location updated successfully", "Emplacement mis à jour avec succès"));
      }

      router.push(warehouseLocationBasePath);
    } catch (error: any) {
      console.error("SAVE LOCATION ERROR:", error);
      toast.error(
        errorMessage(
          error,
          t("Failed to save location", "Échec de l'enregistrement de l'emplacement"),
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
      eyebrow={t("Warehouse", "Entrepôt")}
      title={
        mode === "create"
          ? t("New Location", "Nouvel emplacement")
          : t("Edit Location", "Modifier l'emplacement")
      }
      subtitle={
        mode === "create"
          ? t(
              "Add a bin or shelf inside a branch or warehouse.",
              "Ajoutez un casier ou une étagère dans une agence ou un entrepôt.",
            )
          : t("Update location details.", "Mettez à jour les détails de l'emplacement.")
      }
      actions={
        <Link href={warehouseLocationBasePath} className={secondaryButton}>
          <ArrowLeft size={16} />
          {t("Back to list", "Retour à la liste")}
        </Link>
      }
    >
      {loading ? (
        <div className={formLoadingClass}>
          {t("Loading location...", "Chargement de l'emplacement...")}
        </div>
      ) : (
        <form onSubmit={submit} className={formClass}>
          <div className="grid gap-4">
            {mode === "create" ? (
              <Field
                label={t("Branch *", "Agence *")}
                hint={t(
                  "Only active branches are listed.",
                  "Seules les agences actives sont listées.",
                )}
              >
                <select
                  className={inputClass}
                  required
                  value={form.branchId}
                  disabled={branchesLoading}
                  onChange={(e) => set("branchId", e.target.value)}
                >
                  <option value="">
                    {branchesLoading
                      ? t("Loading branches...", "Chargement des agences...")
                      : t("Select branch", "Sélectionner une agence")}
                  </option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} ({branch.code})
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <Field
                label={t("Branch", "Agence")}
                hint={t(
                  "The branch of a location cannot be changed.",
                  "L'agence d'un emplacement ne peut pas être modifiée.",
                )}
              >
                <input className={inputClass} value={branchLabel} disabled />
              </Field>
            )}

            <Field
              label={t("Location Code *", "Code de l'emplacement *")}
              hint={t(
                "Unique inside the branch. Saved in uppercase.",
                "Unique dans l'agence. Enregistré en majuscules.",
              )}
            >
              <input
                className={inputClass}
                required
                value={form.code}
                placeholder="e.g. A-01-S1"
                onChange={(e) => set("code", e.target.value)}
              />
            </Field>

            <Field label={t("Description", "Description")}>
              <textarea
                className={inputClass}
                rows={3}
                value={form.description}
                placeholder={t(
                  "e.g. Aisle A, Rack 01, Shelf 1",
                  "ex. Allée A, Rayonnage 01, Étagère 1",
                )}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>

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
              <Link href={warehouseLocationBasePath} className={secondaryButton}>
                {t("Cancel", "Annuler")}
              </Link>
            )}
            <button type="submit" disabled={saving} className={buttonClass}>
              {saving
                ? t("Saving...", "Enregistrement...")
                : mode === "create"
                  ? t("Create Location", "Créer l'emplacement")
                  : t("Save Changes", "Enregistrer les modifications")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
