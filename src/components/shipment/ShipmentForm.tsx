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
  sectionClass,
  formGridClass,
  formFooterClass,
} from "@/components/shared/crud-ui";
import useBranchOptions from "@/components/warehouse-location/useBranchOptions";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import CustomerPicker from "./CustomerPicker";
import {
  CARGO_MODES,
  Party,
  SHIPMENT_BASE_PATH,
  Shipment,
  TERMINAL_STATUSES,
  dateInputValue,
} from "./shipment.shared";
import { useLang } from "../Homepages/LanguageProvider";

type PackageRow = {
  packageType: string;
  quantity: string;
  weight: string;
  length: string;
  width: string;
  height: string;
  contentsDescription: string;
};

type ServiceOption = {
  id: string;
  code: string;
  name: string;
  cargoMode: string;
  estimatedDays?: number | null;
};

type FormState = {
  originBranchId: string;
  destinationBranchId: string;
  originCountry: string;
  originCity: string;
  destinationCountry: string;
  destinationCity: string;
  pickupAddress: string;
  deliveryAddress: string;
  serviceTypeId: string;
  cargoMode: string;
  bookingDate: string;
  expectedDeliveryDate: string;
  cargoDescription: string;
  packageCount: string;
  totalWeight: string;
  length: string;
  width: string;
  height: string;
  declaredValue: string;
  currency: string;
  handlingInstructions: string;
  internalNotes: string;
  manualReference: string;
};

const initialForm: FormState = {
  originBranchId: "",
  destinationBranchId: "",
  originCountry: "",
  originCity: "",
  destinationCountry: "",
  destinationCity: "",
  pickupAddress: "",
  deliveryAddress: "",
  serviceTypeId: "",
  cargoMode: "",
  bookingDate: "",
  expectedDeliveryDate: "",
  cargoDescription: "",
  packageCount: "",
  totalWeight: "",
  length: "",
  width: "",
  height: "",
  declaredValue: "",
  currency: "",
  handlingInstructions: "",
  internalNotes: "",
  manualReference: "",
};

const emptyRow = (): PackageRow => ({
  packageType: "",
  quantity: "1",
  weight: "",
  length: "",
  width: "",
  height: "",
  contentsDescription: "",
});

const numStr = (value: unknown) =>
  value === null || value === undefined || value === "" ? "" : String(Number(value));

const toForm = (s: Shipment): FormState => ({
  originBranchId: s.originBranchId ?? "",
  destinationBranchId: s.destinationBranchId ?? "",
  originCountry: s.originCountry ?? "",
  originCity: s.originCity,
  destinationCountry: s.destinationCountry ?? "",
  destinationCity: s.destinationCity,
  pickupAddress: s.pickupAddress ?? "",
  deliveryAddress: s.deliveryAddress,
  serviceTypeId: s.serviceTypeId,
  cargoMode: s.cargoMode,
  bookingDate: dateInputValue(s.bookingDate),
  expectedDeliveryDate: dateInputValue(s.expectedDeliveryDate),
  cargoDescription: s.cargoDescription,
  packageCount: numStr(s.packageCount),
  totalWeight: numStr(s.totalWeight),
  length: numStr(s.length),
  width: numStr(s.width),
  height: numStr(s.height),
  declaredValue: numStr(s.declaredValue),
  currency: s.currency,
  handlingInstructions: s.handlingInstructions ?? "",
  internalNotes: s.internalNotes ?? "",
  manualReference: s.manualReference ?? "",
});

const sameNumber = (a: string, b: string) =>
  a.trim() === "" || b.trim() === "" ? a.trim() === b.trim() : Number(a) === Number(b);

const generateKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

// After confirm / once moving only these fields can still change
const LIMITED_KEYS = [
  "deliveryAddress",
  "expectedDeliveryDate",
  "handlingInstructions",
  "internalNotes",
];

export default function ShipmentForm({ mode, embedded = false, onSuccess }: CrudFormProps) {
  const { t } = useLang();
  const shipmentBasePath = useDashboardPath(SHIPMENT_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const params = useParams<{ id: string }>();
  const id = mode === "edit" ? String(params?.id ?? "") : "";

  const idempotencyKey = useRef(generateKey());

  const { branches } = useBranchOptions(true);
  const [services, setServices] = useState<ServiceOption[]>([]);

  const [form, setForm] = useState<FormState>(initialForm);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [sender, setSender] = useState<Party | null>(null);
  const [receiver, setReceiver] = useState<Party | null>(null);
  const [originalParties, setOriginalParties] = useState({ senderId: "", receiverId: "" });
  const [rows, setRows] = useState<PackageRow[]>([]);

  const [trackingNumber, setTrackingNumber] = useState("");
  const [hasPackages, setHasPackages] = useState(false);
  const [limited, setLimited] = useState(false);
  const [blocked, setBlocked] = useState(false);

  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const dis = (key: string) => {
    if (mode === "create") return false;
    if (blocked) return true;
    if (limited) return !LIMITED_KEYS.includes(key);
    if ((key === "packageCount" || key === "totalWeight") && hasPackages) return true;
    return false;
  };

  // active service types for the dropdown
  useEffect(() => {
    api
      .get("/api/v1/service-types", {
        params: { page: 1, limit: 100, isActive: "true", sortBy: "name", sortOrder: "asc" },
      })
      .then((res) => setServices(unwrapList(res)))
      .catch(() => setServices([]));
  }, []);

  // load shipment for edit
  useEffect(() => {
    if (mode !== "edit" || !id) return;

    let cancelled = false;

    api
      .get(`/api/v1/shipments/${id}`)
      .then((res) => {
        if (cancelled) return;

        const s = res?.data?.data as Shipment;
        const data = toForm(s);

        setForm(data);
        setOriginal(data);
        setSender(s.sender ?? null);
        setReceiver(s.receiver ?? null);
        setOriginalParties({ senderId: s.senderId, receiverId: s.receiverId });
        setTrackingNumber(s.trackingNumber);
        setHasPackages((s._count?.packages ?? 0) > 0);
        setBlocked(s.recordStatus === "CANCELLED" || TERMINAL_STATUSES.includes(s.status));
        setLimited(s.recordStatus === "CONFIRMED" || s.status !== "BOOKED");
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(
              error,
              t("Failed to load shipment", "Échec du chargement de l'expédition"),
            ),
          );
          router.push(shipmentBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, id, router, t, shipmentBasePath]);

  // ---------- package rows (create only) ----------

  const updateRow = (index: number, key: keyof PackageRow, value: string) =>
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)));

  const usedRows = rows.filter((row) =>
    Object.values(row).some((value, i) => i !== 1 && value.trim() !== ""),
  );

  const rowsTotalWeight = usedRows.reduce((sum, row) => sum + (Number(row.weight) || 0), 0);

  // ---------- validation ----------

  const validate = () => {
    if (mode === "create") {
      if (!sender) return t("Select the sender", "Sélectionnez l'expéditeur");
      if (!receiver) return t("Select the receiver", "Sélectionnez le destinataire");
      if (!form.serviceTypeId) return t("Select a service type", "Sélectionnez un type de service");
    }

    if (!blocked) {
      if (!dis("cargoDescription") && form.cargoDescription.trim().length < 2) {
        return t("Cargo description is required", "La description du fret est obligatoire");
      }
      if (!dis("originCity") && mode === "edit" && form.originCity.trim().length < 2) {
        return t("Origin city is required", "La ville d'origine est obligatoire");
      }
      if (!dis("destinationCity") && mode === "edit" && form.destinationCity.trim().length < 2) {
        return t("Destination city is required", "La ville de destination est obligatoire");
      }
      if (!dis("deliveryAddress") && mode === "edit" && form.deliveryAddress.trim().length < 3) {
        return t("Delivery address is required", "L'adresse de livraison est obligatoire");
      }
    }

    for (const [index, row] of usedRows.entries()) {
      const weight = Number(row.weight);
      if (row.weight.trim() === "" || Number.isNaN(weight) || weight < 0) {
        return t(
          `Package ${index + 1}: enter a valid weight`,
          `Colis ${index + 1} : saisissez un poids valide`,
        );
      }
      const qty = Number(row.quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        return t(
          `Package ${index + 1}: quantity must be a whole number, 1 or more`,
          `Colis ${index + 1} : la quantité doit être un nombre entier, 1 ou plus`,
        );
      }
    }

    return "";
  };

  // ---------- submit ----------

  const submit = async (saveAsDraft: boolean) => {
    const problem = validate();
    if (problem) {
      toast.error(problem);
      return;
    }

    setSaving(true);

    try {
      if (mode === "create") {
        const payload: Record<string, unknown> = {
          senderId: sender?.id,
          receiverId: receiver?.id,
          serviceTypeId: form.serviceTypeId,
          cargoDescription: form.cargoDescription.trim(),
          saveAsDraft,
          idempotencyKey: idempotencyKey.current,
        };

        const textKeys = [
          "originBranchId",
          "destinationBranchId",
          "originCountry",
          "originCity",
          "destinationCountry",
          "destinationCity",
          "pickupAddress",
          "deliveryAddress",
          "cargoMode",
          "bookingDate",
          "expectedDeliveryDate",
          "handlingInstructions",
          "internalNotes",
          "manualReference",
        ] as const;

        for (const key of textKeys) {
          const value = form[key].trim();
          if (value) payload[key] = value;
        }

        if (form.currency.trim()) payload.currency = form.currency.trim().toUpperCase();

        for (const key of ["length", "width", "height", "declaredValue"] as const) {
          if (form[key].trim() !== "") payload[key] = Number(form[key]);
        }

        if (usedRows.length > 0) {
          payload.packages = usedRows.map((row) => ({
            ...(row.packageType.trim() && { packageType: row.packageType.trim() }),
            quantity: Number(row.quantity) || 1,
            weight: Number(row.weight),
            ...(row.length.trim() !== "" && { length: Number(row.length) }),
            ...(row.width.trim() !== "" && { width: Number(row.width) }),
            ...(row.height.trim() !== "" && { height: Number(row.height) }),
            ...(row.contentsDescription.trim() && {
              contentsDescription: row.contentsDescription.trim(),
            }),
          }));
        } else {
          if (form.packageCount.trim() !== "") payload.packageCount = Number(form.packageCount);
          if (form.totalWeight.trim() !== "") payload.totalWeight = Number(form.totalWeight);
        }

        const res = await api.post("/api/v1/shipments", payload);
        const created = res?.data?.data as Shipment;

        toast.success(
          saveAsDraft
            ? t("Draft saved", "Brouillon enregistré")
            : t("Shipment booked successfully", "Expédition réservée avec succès"),
        );
        router.push(`${shipmentBasePath}/${created.id}`);
        return;
      }

      // ----- edit: send only what changed -----
      if (!original) return;

      const payload: Record<string, unknown> = {};
      const can = (key: string) => !dis(key);

      if (can("senderId") && sender && sender.id !== originalParties.senderId) {
        payload.senderId = sender.id;
      }
      if (can("receiverId") && receiver && receiver.id !== originalParties.receiverId) {
        payload.receiverId = receiver.id;
      }

      for (const key of ["originBranchId", "destinationBranchId"] as const) {
        if (can(key) && form[key] !== original[key]) payload[key] = form[key] || null;
      }

      for (const key of [
        "originCountry",
        "destinationCountry",
        "pickupAddress",
        "handlingInstructions",
        "internalNotes",
        "manualReference",
        "originCity",
        "destinationCity",
        "deliveryAddress",
        "cargoDescription",
      ] as const) {
        if (can(key) && form[key].trim() !== original[key]) payload[key] = form[key].trim();
      }

      if (can("serviceTypeId") && form.serviceTypeId !== original.serviceTypeId) {
        payload.serviceTypeId = form.serviceTypeId;
      }
      if (can("cargoMode") && form.cargoMode && form.cargoMode !== original.cargoMode) {
        payload.cargoMode = form.cargoMode;
      }
      if (can("currency") && form.currency.trim().toUpperCase() !== original.currency) {
        payload.currency = form.currency.trim();
      }
      if (can("bookingDate") && form.bookingDate && form.bookingDate !== original.bookingDate) {
        payload.bookingDate = form.bookingDate;
      }
      if (
        can("expectedDeliveryDate") &&
        form.expectedDeliveryDate !== original.expectedDeliveryDate
      ) {
        payload.expectedDeliveryDate = form.expectedDeliveryDate || null;
      }

      for (const key of ["length", "width", "height", "declaredValue"] as const) {
        if (can(key) && !sameNumber(form[key], original[key])) {
          payload[key] = form[key].trim() === "" ? null : Number(form[key]);
        }
      }
      for (const key of ["packageCount", "totalWeight"] as const) {
        if (can(key) && form[key].trim() !== "" && !sameNumber(form[key], original[key])) {
          payload[key] = Number(form[key]);
        }
      }

      if (Object.keys(payload).length === 0) {
        toast(t("No changes to save", "Aucune modification à enregistrer"));
        setSaving(false);
        return;
      }

      await api.patch(`/api/v1/shipments/${id}`, payload);
      toast.success(t("Shipment updated successfully", "Expédition mise à jour avec succès"));
      router.push(`${shipmentBasePath}/${id}`);
    } catch (error: any) {
      console.error("SAVE SHIPMENT ERROR:", error);
      toast.error(
        errorMessage(
          error,
          t("Failed to save shipment", "Échec de l'enregistrement de l'expédition"),
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  // ---------- small render helper ----------

  const text = (
    key: keyof FormState,
    label: string,
    options: { type?: string; placeholder?: string; hint?: string; step?: string } = {},
  ) => (
    <Field label={label} hint={options.hint}>
      <input
        className={inputClass}
        type={options.type ?? "text"}
        step={options.step}
        min={options.type === "number" ? "0" : undefined}
        placeholder={options.placeholder}
        disabled={dis(key)}
        value={form[key]}
        onChange={(e) => set(key, e.target.value)}
      />
    </Field>
  );

  const branchSelect = (key: "originBranchId" | "destinationBranchId", label: string) => (
    <Field label={label}>
      <select
        className={inputClass}
        disabled={dis(key)}
        value={form[key]}
        onChange={(e) => set(key, e.target.value)}
      >
        <option value="">{t("Not set", "Non défini")}</option>
        {branches.map((branch) => (
          <option key={branch.id} value={branch.id}>
            {branch.name} ({branch.code})
          </option>
        ))}
      </select>
    </Field>
  );

  const section = (title: string, hint?: string) => (
    <div className="mb-4">
      <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
        {title}
      </h2>
      {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
    </div>
  );

  return (
    <FormShell
      embedded={embedded}
      mode={mode}
      eyebrow={t("Cargo", "Fret")}
      title={
        mode === "create"
          ? t("New Shipment", "Nouvelle expédition")
          : t(`Edit ${trackingNumber}`, `Modifier ${trackingNumber}`)
      }
      subtitle={
        mode === "create"
          ? t(
              "Book a shipment now, or save it as a draft and book it later.",
              "Réservez une expédition maintenant, ou enregistrez-la comme brouillon pour la réserver plus tard.",
            )
          : blocked
            ? t(
                "This shipment is finished or cancelled and can no longer be edited.",
                "Cette expédition est terminée ou annulée et ne peut plus être modifiée.",
              )
            : limited
              ? t(
                  "This shipment is confirmed or in progress: only the delivery address, expected date, handling instructions and internal notes can change.",
                  "Cette expédition est confirmée ou en cours : seuls l'adresse de livraison, la date prévue, les instructions de manutention et les notes internes peuvent être modifiés.",
                )
              : t("Update the shipment details.", "Mettez à jour les détails de l'expédition.")
      }
      actions={
        <Link
          href={mode === "edit" && id ? `${shipmentBasePath}/${id}` : shipmentBasePath}
          className={secondaryButton}
        >
          <ArrowLeft size={16} />
          {t("Back", "Retour")}
        </Link>
      }
    >
      {loading ? (
        <div className={formLoadingClass}>
          {t("Loading shipment...", "Chargement de l'expédition...")}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit(false);
          }}
          className="space-y-6"
        >
          {/* Parties */}
          <div className={sectionClass}>
            {section(t("Sender and Receiver", "Expéditeur et destinataire"))}
            <div className={formGridClass}>
              <CustomerPicker
                label={t("Sender *", "Expéditeur *")}
                value={sender}
                onChange={setSender}
                disabled={dis("senderId")}
              />
              <CustomerPicker
                label={t("Receiver *", "Destinataire *")}
                value={receiver}
                onChange={setReceiver}
                disabled={dis("receiverId")}
              />
            </div>
          </div>

          {/* Route */}
          <div className={sectionClass}>
            {section(
              t("Route", "Itinéraire"),
              t(
                "Cities, countries and the delivery address are filled from the branch or customer when left empty.",
                "Les villes, les pays et l'adresse de livraison sont repris de l'agence ou du client lorsqu'ils sont laissés vides.",
              ),
            )}
            <div className={formGridClass}>
              {branchSelect("originBranchId", t("Origin Branch", "Agence d'origine"))}
              {branchSelect(
                "destinationBranchId",
                t("Destination Branch", "Agence de destination"),
              )}
              {text("originCity", t("Origin City", "Ville d'origine"))}
              {text("destinationCity", t("Destination City", "Ville de destination"))}
              {text("originCountry", t("Origin Country", "Pays d'origine"))}
              {text("destinationCountry", t("Destination Country", "Pays de destination"))}
              <div className="sm:col-span-2">
                {text("pickupAddress", t("Pickup Address", "Adresse d'enlèvement"))}
              </div>
              <div className="sm:col-span-2">
                {text("deliveryAddress", t("Delivery Address", "Adresse de livraison"))}
              </div>
            </div>
          </div>

          {/* Service */}
          <div className={sectionClass}>
            {section(t("Service and Dates", "Service et dates"))}
            <div className={formGridClass}>
              <Field label={t("Service Type *", "Type de service *")}>
                <select
                  className={inputClass}
                  disabled={dis("serviceTypeId")}
                  value={form.serviceTypeId}
                  onChange={(e) => {
                    const service = services.find((item) => item.id === e.target.value);
                    set("serviceTypeId", e.target.value);
                    if (service && mode === "create") set("cargoMode", service.cargoMode);
                  }}
                >
                  <option value="">{t("Select service", "Sélectionner un service")}</option>
                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} ({service.code}) · {service.cargoMode}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                label={t("Cargo Mode", "Mode de fret")}
                hint={t(
                  "Follows the service type unless changed.",
                  "Suit le type de service sauf modification.",
                )}
              >
                <select
                  className={inputClass}
                  disabled={dis("cargoMode")}
                  value={form.cargoMode}
                  onChange={(e) => set("cargoMode", e.target.value)}
                >
                  <option value="">{t("Same as service", "Identique au service")}</option>
                  {CARGO_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </Field>

              {text("bookingDate", t("Booking Date", "Date de réservation"), {
                type: "date",
                hint: t("Empty = today.", "Vide = aujourd'hui."),
              })}
              {text(
                "expectedDeliveryDate",
                t("Expected Delivery Date", "Date de livraison prévue"),
                {
                  type: "date",
                  hint: t(
                    "Empty = booking date + the service's estimated days.",
                    "Vide = date de réservation + délai estimé du service.",
                  ),
                },
              )}
            </div>
          </div>

          {/* Cargo */}
          <div className={sectionClass}>
            {section(t("Cargo", "Fret"))}
            <div className={formGridClass}>
              <div className="sm:col-span-2">
                <Field label={t("Cargo Description *", "Description du fret *")}>
                  <textarea
                    className={inputClass}
                    rows={2}
                    disabled={dis("cargoDescription")}
                    value={form.cargoDescription}
                    onChange={(e) => set("cargoDescription", e.target.value)}
                  />
                </Field>
              </div>

              {text("declaredValue", t("Declared Value", "Valeur déclarée"), {
                type: "number",
                step: "0.01",
                hint: t("Used for insurance.", "Utilisée pour l'assurance."),
              })}
              {text("currency", t("Currency", "Devise"), {
                placeholder: t("Company default", "Valeur par défaut de l'entreprise"),
                hint: t("3-letter code, e.g. USD.", "Code de 3 lettres, ex. USD."),
              })}

              {text("length", t("Length (cm)", "Longueur (cm)"), { type: "number", step: "0.01" })}
              {text("width", t("Width (cm)", "Largeur (cm)"), { type: "number", step: "0.01" })}
              {text("height", t("Height (cm)", "Hauteur (cm)"), { type: "number", step: "0.01" })}
              {text("manualReference", t("Manual Reference", "Référence manuelle"), {
                hint: t(
                  "Owner / admin only. Must be unique.",
                  "Propriétaire / admin uniquement. Doit être unique.",
                ),
              })}

              <div className="sm:col-span-2">
                <Field label={t("Handling Instructions", "Instructions de manutention")}>
                  <textarea
                    className={inputClass}
                    rows={2}
                    disabled={dis("handlingInstructions")}
                    value={form.handlingInstructions}
                    onChange={(e) => set("handlingInstructions", e.target.value)}
                  />
                </Field>
              </div>

              <div className="sm:col-span-2">
                <Field
                  label={t("Internal Notes", "Notes internes")}
                  hint={t(
                    "Never shown on the public tracking page.",
                    "Jamais affichées sur la page de suivi publique.",
                  )}
                >
                  <textarea
                    className={inputClass}
                    rows={2}
                    disabled={dis("internalNotes")}
                    value={form.internalNotes}
                    onChange={(e) => set("internalNotes", e.target.value)}
                  />
                </Field>
              </div>
            </div>
          </div>

          {/* Packages */}
          <div className={sectionClass}>
            {section(
              t("Packages", "Colis"),
              mode === "create"
                ? t(
                    "Add one row per package (one barcode label each). Count and total weight are calculated from the rows.",
                    "Ajoutez une ligne par colis (une étiquette code-barres chacun). Le nombre et le poids total sont calculés à partir des lignes.",
                  )
                : hasPackages
                  ? t(
                      "Count and total weight are calculated from the packages, so they cannot be typed here.",
                      "Le nombre et le poids total sont calculés à partir des colis, ils ne peuvent donc pas être saisis ici.",
                    )
                  : t(
                      "This shipment has no package rows, so the totals are entered by hand.",
                      "Cette expédition n'a pas de lignes de colis, les totaux sont donc saisis manuellement.",
                    ),
            )}

            {mode === "create" && (
              <div className="space-y-3">
                {rows.map((row, index) => (
                  <div key={index} className="rounded-xl border border-slate-200 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-700">
                        {t("Package", "Colis")} {index + 1}
                      </p>
                      <button
                        type="button"
                        className="text-slate-400 hover:text-red-600"
                        onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                        aria-label={t("Remove package", "Retirer le colis")}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                      <input
                        className={`${inputClass} mt-0`}
                        placeholder={t("Type (Carton)", "Type (Carton)")}
                        value={row.packageType}
                        onChange={(e) => updateRow(index, "packageType", e.target.value)}
                      />
                      <input
                        className={`${inputClass} mt-0`}
                        type="number"
                        min="1"
                        step="1"
                        placeholder={t("Qty", "Qté")}
                        value={row.quantity}
                        onChange={(e) => updateRow(index, "quantity", e.target.value)}
                      />
                      <input
                        className={`${inputClass} mt-0`}
                        type="number"
                        min="0"
                        step="0.001"
                        placeholder={t("Weight kg *", "Poids kg *")}
                        value={row.weight}
                        onChange={(e) => updateRow(index, "weight", e.target.value)}
                      />
                      <input
                        className={`${inputClass} mt-0`}
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={t("L cm", "L cm")}
                        value={row.length}
                        onChange={(e) => updateRow(index, "length", e.target.value)}
                      />
                      <input
                        className={`${inputClass} mt-0`}
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={t("W cm", "l cm")}
                        value={row.width}
                        onChange={(e) => updateRow(index, "width", e.target.value)}
                      />
                      <input
                        className={`${inputClass} mt-0`}
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={t("H cm", "H cm")}
                        value={row.height}
                        onChange={(e) => updateRow(index, "height", e.target.value)}
                      />
                      <input
                        className={`${inputClass} mt-0 sm:col-span-3 lg:col-span-6`}
                        placeholder={t("Contents description", "Description du contenu")}
                        value={row.contentsDescription}
                        onChange={(e) => updateRow(index, "contentsDescription", e.target.value)}
                      />
                    </div>
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    className={secondaryButton}
                    onClick={() => setRows((prev) => [...prev, emptyRow()])}
                  >
                    <Plus size={16} />
                    {t("Add Package", "Ajouter un colis")}
                  </button>

                  {usedRows.length > 0 && (
                    <p className="text-sm text-slate-600">
                      {usedRows.length} {t("package(s)", "colis")} ·{" "}
                      <strong>
                        {rowsTotalWeight.toLocaleString(undefined, { maximumFractionDigits: 3 })} kg
                      </strong>
                    </p>
                  )}
                </div>
              </div>
            )}

            {(mode === "edit" || usedRows.length === 0) && (
              <div className={`grid gap-4 sm:grid-cols-2 ${mode === "create" ? "mt-4" : ""}`}>
                {text("packageCount", t("Package Count", "Nombre de colis"), {
                  type: "number",
                  step: "1",
                  hint:
                    mode === "create"
                      ? t(
                          "Used when no package rows are added. Empty = 1.",
                          "Utilisé lorsqu'aucune ligne de colis n'est ajoutée. Vide = 1.",
                        )
                      : undefined,
                })}
                {text("totalWeight", t("Total Weight (kg)", "Poids total (kg)"), {
                  type: "number",
                  step: "0.001",
                })}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className={formFooterClass}>
            {!embedded && (
              <Link
                href={mode === "edit" && id ? `${shipmentBasePath}/${id}` : shipmentBasePath}
                className={secondaryButton}
              >
                {t("Cancel", "Annuler")}
              </Link>
            )}

            {mode === "create" ? (
              <>
                <button
                  type="button"
                  disabled={saving}
                  className={secondaryButton}
                  onClick={() => void submit(true)}
                >
                  {t("Save as Draft", "Enregistrer comme brouillon")}
                </button>
                <button type="submit" disabled={saving} className={buttonClass}>
                  {saving
                    ? t("Saving...", "Enregistrement...")
                    : t("Book Shipment", "Réserver l'expédition")}
                </button>
              </>
            ) : (
              <button type="submit" disabled={saving || blocked} className={buttonClass}>
                {saving
                  ? t("Saving...", "Enregistrement...")
                  : t("Save Changes", "Enregistrer les modifications")}
              </button>
            )}
          </div>
        </form>
      )}
    </FormShell>
  );
}
