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
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { PACKAGE_BASE_PATH, PackageItem, ShipmentRef, canEditPackages } from "./package.shared";
import ShipmentPicker from "./ShipmentPicker";
import { useLang } from "../Homepages/LanguageProvider";

type FormState = {
  packageType: string;
  quantity: string;
  weight: string;
  length: string;
  width: string;
  height: string;
  contentsDescription: string;
  locationId: string;
  copies: string;
};

const initialForm: FormState = {
  packageType: "",
  quantity: "1",
  weight: "",
  length: "",
  width: "",
  height: "",
  contentsDescription: "",
  locationId: "",
  copies: "1",
};

const numStr = (value: unknown) =>
  value === null || value === undefined || value === "" ? "" : String(Number(value));

const sameNumber = (a: string, b: string) =>
  a.trim() === "" || b.trim() === "" ? a.trim() === b.trim() : Number(a) === Number(b);

export default function PackageForm({ mode, embedded = false, onSuccess }: CrudFormProps) {
  const { t } = useLang();
  const packageBasePath = useDashboardPath(PACKAGE_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = mode === "edit" ? String(params?.id ?? "") : "";
  const presetShipmentId = mode === "create" ? searchParams.get("shipmentId") : null;

  const [form, setForm] = useState<FormState>(initialForm);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [shipment, setShipment] = useState<ShipmentRef | null>(null);
  const [barcode, setBarcode] = useState("");
  const [locations, setLocations] = useState<
    { id: string; code: string; description?: string | null }[]
  >([]);
  const [loading, setLoading] = useState(mode === "edit" || Boolean(presetShipmentId));
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const blocked = mode === "edit" && shipment ? !canEditPackages(shipment) : false;
  const listHref = shipment ? `${packageBasePath}?shipmentId=${shipment.id}` : packageBasePath;

  // prefill the shipment when the page is opened from a shipment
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

  // load the package for edit
  useEffect(() => {
    if (mode !== "edit" || !id) return;

    let cancelled = false;

    api
      .get(`/api/v1/packages/${id}`)
      .then((res) => {
        if (cancelled) return;

        const p = res?.data?.data as PackageItem;
        const data: FormState = {
          packageType: p.packageType ?? "",
          quantity: String(p.quantity),
          weight: numStr(p.weight),
          length: numStr(p.length),
          width: numStr(p.width),
          height: numStr(p.height),
          contentsDescription: p.contentsDescription ?? "",
          locationId: "",
          copies: "1",
        };

        setForm(data);
        setOriginal(data);
        setBarcode(p.packageNumber);
        setShipment(p.shipment ?? null);
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(error, t("Failed to load package", "Échec du chargement du colis")),
          );
          router.push(packageBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, id, router, t, packageBasePath]);

  // storage locations of the branch that holds the chosen shipment (create only)
  useEffect(() => {
    if (mode !== "create" || !shipment) {
      setLocations([]);
      return;
    }

    let cancelled = false;

    api
      .get("/api/v1/warehouse-locations", {
        params: {
          page: 1,
          limit: 100,
          isActive: "true",
          sortBy: "code",
          sortOrder: "asc",
          branchId: shipment.currentBranchId || undefined,
        },
      })
      .then((res) => {
        if (!cancelled) setLocations(unwrapList(res));
      })
      .catch(() => {
        if (!cancelled) setLocations([]);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, shipment]);

  const validate = () => {
    if (mode === "create" && !shipment)
      return t("Select the shipment", "Sélectionnez l'expédition");

    const weight = Number(form.weight);
    if (form.weight.trim() === "" || Number.isNaN(weight) || weight < 0) {
      return t("Enter a valid weight", "Saisissez un poids valide");
    }

    const qty = Number(form.quantity);
    if (!Number.isInteger(qty) || qty < 1)
      return t(
        "Quantity must be a whole number, 1 or more",
        "La quantité doit être un nombre entier, 1 ou plus",
      );

    if (mode === "create") {
      const copies = Number(form.copies);
      if (!Number.isInteger(copies) || copies < 1 || copies > 50) {
        return t(
          "Copies must be a whole number from 1 to 50",
          "Le nombre de copies doit être un entier de 1 à 50",
        );
      }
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
          shipmentId: shipment?.id,
          quantity: Number(form.quantity),
          weight: Number(form.weight),
        };

        if (form.packageType.trim()) payload.packageType = form.packageType.trim();
        if (form.contentsDescription.trim()) {
          payload.contentsDescription = form.contentsDescription.trim();
        }
        if (form.locationId) payload.locationId = form.locationId;
        for (const key of ["length", "width", "height"] as const) {
          if (form[key].trim() !== "") payload[key] = Number(form[key]);
        }
        if (Number(form.copies) > 1) payload.copies = Number(form.copies);

        const res = await api.post("/api/v1/packages", payload);
        const created = unwrapList(res);

        toast.success(
          created.length > 1
            ? t(`${created.length} packages created`, `${created.length} colis créés`)
            : t("Package created", "Colis créé"),
        );
        router.push(`${packageBasePath}?shipmentId=${shipment?.id}`);
        return;
      }

      // ----- edit: send only what changed -----
      if (!original) return;

      const payload: Record<string, unknown> = {};

      for (const key of ["packageType", "contentsDescription"] as const) {
        if (form[key].trim() !== original[key]) payload[key] = form[key].trim();
      }
      if (Number(form.quantity) !== Number(original.quantity)) {
        payload.quantity = Number(form.quantity);
      }
      if (!sameNumber(form.weight, original.weight)) payload.weight = Number(form.weight);
      for (const key of ["length", "width", "height"] as const) {
        if (!sameNumber(form[key], original[key])) {
          payload[key] = form[key].trim() === "" ? null : Number(form[key]);
        }
      }

      if (Object.keys(payload).length === 0) {
        toast(t("No changes to save", "Aucune modification à enregistrer"));
        setSaving(false);
        return;
      }

      await api.patch(`/api/v1/packages/${id}`, payload);
      toast.success(t("Package updated successfully", "Colis mis à jour avec succès"));
      router.push(listHref);
    } catch (error: any) {
      console.error("SAVE PACKAGE ERROR:", error);
      toast.error(
        errorMessage(error, t("Failed to save package", "Échec de l'enregistrement du colis")),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormShell
      embedded={embedded}
      mode={mode}
      eyebrow={t("Cargo", "Fret")}
      title={
        mode === "create"
          ? t("New Package", "Nouveau colis")
          : t(`Edit ${barcode}`, `Modifier ${barcode}`)
      }
      subtitle={
        mode === "create"
          ? t(
              "Add a package to a shipment. Its barcode is generated automatically.",
              "Ajoutez un colis à une expédition. Son code-barres est généré automatiquement.",
            )
          : blocked
            ? t(
                "This shipment has already been dispatched or cancelled, so its packages can no longer be edited.",
                "Cette expédition a déjà été expédiée ou annulée, ses colis ne peuvent donc plus être modifiés.",
              )
            : t("Update package details.", "Mettez à jour les détails du colis.")
      }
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
                  value={shipment}
                  onChange={setShipment}
                />
              ) : (
                <Field
                  label={t("Shipment", "Expédition")}
                  hint={t(
                    "The shipment of a package cannot be changed.",
                    "L'expédition d'un colis ne peut pas être modifiée.",
                  )}
                >
                  <input className={inputClass} disabled value={shipment?.trackingNumber ?? ""} />
                </Field>
              )}
            </div>

            <Field label={t("Package Type", "Type de colis")}>
              <input
                className={inputClass}
                value={form.packageType}
                disabled={blocked}
                placeholder={t("e.g. Carton, Pallet, Drum", "ex. Carton, Palette, Fût")}
                onChange={(e) => set("packageType", e.target.value)}
              />
            </Field>

            <Field label={t("Quantity (items inside)", "Quantité (articles à l'intérieur)")}>
              <input
                className={inputClass}
                type="number"
                min="1"
                step="1"
                disabled={blocked}
                value={form.quantity}
                onChange={(e) => set("quantity", e.target.value)}
              />
            </Field>

            <Field label={t("Weight (kg) *", "Poids (kg) *")}>
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.001"
                required
                disabled={blocked}
                value={form.weight}
                onChange={(e) => set("weight", e.target.value)}
              />
            </Field>

            {mode === "create" ? (
              <Field
                label={t("Copies", "Copies")}
                hint={t(
                  "Create several identical packages at once (1 to 50).",
                  "Créez plusieurs colis identiques en une fois (1 à 50).",
                )}
              >
                <input
                  className={inputClass}
                  type="number"
                  min="1"
                  max="50"
                  step="1"
                  value={form.copies}
                  onChange={(e) => set("copies", e.target.value)}
                />
              </Field>
            ) : (
              <div />
            )}

            <Field label={t("Length (cm)", "Longueur (cm)")}>
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                disabled={blocked}
                value={form.length}
                onChange={(e) => set("length", e.target.value)}
              />
            </Field>

            <Field label={t("Width (cm)", "Largeur (cm)")}>
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                disabled={blocked}
                value={form.width}
                onChange={(e) => set("width", e.target.value)}
              />
            </Field>

            <Field label={t("Height (cm)", "Hauteur (cm)")}>
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                disabled={blocked}
                value={form.height}
                onChange={(e) => set("height", e.target.value)}
              />
            </Field>

            {mode === "create" && (
              <Field
                label={t("Storage Location", "Emplacement de stockage")}
                hint={
                  shipment
                    ? t(
                        "Locations of the branch holding the shipment.",
                        "Emplacements de l'agence qui détient l'expédition.",
                      )
                    : t("Select a shipment first.", "Sélectionnez d'abord une expédition.")
                }
              >
                <select
                  className={inputClass}
                  value={form.locationId}
                  disabled={!shipment}
                  onChange={(e) => set("locationId", e.target.value)}
                >
                  <option value="">{t("Not stored yet", "Pas encore stocké")}</option>
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.code}
                      {location.description
                        ? t(` - ${location.description}`, ` - ${location.description}`)
                        : ""}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            <div className="sm:col-span-2">
              <Field label={t("Contents Description", "Description du contenu")}>
                <textarea
                  className={inputClass}
                  rows={2}
                  disabled={blocked}
                  value={form.contentsDescription}
                  onChange={(e) => set("contentsDescription", e.target.value)}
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
            <button type="submit" disabled={saving || blocked} className={buttonClass}>
              {saving
                ? t("Saving...", "Enregistrement...")
                : mode === "create"
                  ? Number(form.copies) > 1
                    ? t(`Create ${form.copies} Packages`, `Créer ${form.copies} colis`)
                    : t("Create Package", "Créer le colis")
                  : t("Save Changes", "Enregistrer les modifications")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
