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
  sectionClass,
  formGridClass,
  formFooterClass,
} from "@/components/shared/crud-ui";
import ShipmentPicker from "@/components/package/ShipmentPicker";
import { ShipmentRef } from "@/components/package/package.shared";
import { Shipment, dateInputValue, moneyText } from "@/components/shipment/shipment.shared";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CHARGE_TYPES, INVOICE_BASE_PATH, Invoice } from "./billing.shared";
import { useLang } from "../Homepages/LanguageProvider";

type ItemRow = { type: string; description: string; quantity: string; unitPrice: string };

const emptyRow = (): ItemRow => ({
  type: "FREIGHT",
  description: "",
  quantity: "1",
  unitPrice: "",
});

const rowAmount = (row: ItemRow) => (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0);

// Create = invoice a shipment. Edit = change a DRAFT invoice (items, discount, tax, due date, notes).
export default function InvoiceForm({ mode, embedded = false, onSuccess }: CrudFormProps) {
  const { t } = useLang();
  const invoiceBasePath = useDashboardPath(INVOICE_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = mode === "edit" ? String(params?.id ?? "") : "";
  const presetShipmentId = mode === "create" ? searchParams.get("shipmentId") : null;

  const [shipmentRef, setShipmentRef] = useState<ShipmentRef | null>(null);
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [invoice, setInvoice] = useState<Invoice | null>(null);

  const [billTo, setBillTo] = useState<"SENDER" | "RECEIVER">("SENDER");
  const [source, setSource] = useState<"charges" | "custom">("charges");
  const [rows, setRows] = useState<ItemRow[]>([emptyRow()]);
  const [originalRows, setOriginalRows] = useState("");
  const [discount, setDiscount] = useState("0");
  const [tax, setTax] = useState("0");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [original, setOriginal] = useState<{
    discount: string;
    tax: string;
    dueDate: string;
    notes: string;
  } | null>(null);

  const [loading, setLoading] = useState(mode === "edit" || Boolean(presetShipmentId));
  const [saving, setSaving] = useState(false);

  const blocked = mode === "edit" && invoice ? invoice.status !== "DRAFT" : false;

  // load the full shipment (parties + charges + invoices) when one is chosen
  const loadShipment = (shipmentId: string) =>
    api
      .get(`/api/v1/shipments/${shipmentId}`)
      .then((res) => {
        const data = res?.data?.data as Shipment;
        setShipment(data);
        setSource((data.charges?.length ?? 0) > 0 ? "charges" : "custom");
      })
      .catch(() =>
        toast.error(t("Failed to load the shipment", "Échec du chargement de l'expédition")),
      );

  useEffect(() => {
    if (!presetShipmentId) return;

    let cancelled = false;

    api
      .get(`/api/v1/shipments/${presetShipmentId}`)
      .then((res) => {
        if (cancelled) return;
        const data = res?.data?.data as Shipment;
        setShipment(data);
        setShipmentRef(data as unknown as ShipmentRef);
        setSource((data.charges?.length ?? 0) > 0 ? "charges" : "custom");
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
      .get(`/api/v1/invoices/${id}`)
      .then((res) => {
        if (cancelled) return;

        const data = res?.data?.data as Invoice;
        const nextRows: ItemRow[] = (data.items ?? []).map((item) => ({
          type: item.type,
          description: item.description,
          quantity: String(item.quantity),
          unitPrice: String(Number(item.unitPrice)),
        }));

        setInvoice(data);
        setRows(nextRows.length > 0 ? nextRows : [emptyRow()]);
        setOriginalRows(JSON.stringify(nextRows));
        setDiscount(String(Number(data.discount)));
        setTax(String(Number(data.tax)));
        setDueDate(dateInputValue(data.dueDate));
        setNotes(data.notes ?? "");
        setOriginal({
          discount: String(Number(data.discount)),
          tax: String(Number(data.tax)),
          dueDate: dateInputValue(data.dueDate),
          notes: data.notes ?? "",
        });
        setSource("custom");
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(error, t("Failed to load invoice", "Échec du chargement de la facture")),
          );
          router.push(invoiceBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, id, router, t, invoiceBasePath]);

  const updateRow = (index: number, key: keyof ItemRow, value: string) =>
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)));

  // ---------- totals preview ----------

  const chargeItems = shipment?.charges ?? [];
  const subtotal =
    mode === "create" && source === "charges"
      ? chargeItems.reduce((sum, charge) => sum + Number(charge.amount), 0)
      : rows.reduce((sum, row) => sum + rowAmount(row), 0);
  const discountNumber = Number(discount) || 0;
  const taxNumber = Number(tax) || 0;
  const total = subtotal - discountNumber + taxNumber;
  const currency = shipment?.currency ?? invoice?.currency ?? "";

  const liveInvoice = shipment?.invoices?.find((item) => item.status !== "CANCELLED");

  const validate = () => {
    if (mode === "create" && !shipment)
      return t("Select the shipment", "Sélectionnez l'expédition");
    if (mode === "create" && liveInvoice)
      return t(
        `This shipment already has invoice ${liveInvoice.invoiceNumber}`,
        `Cette expédition a déjà la facture ${liveInvoice.invoiceNumber}`,
      );

    if (mode === "edit" || source === "custom") {
      if (rows.length === 0) return t("Add at least one item", "Ajoutez au moins un article");

      for (const [index, row] of rows.entries()) {
        if (row.description.trim().length < 2)
          return t(
            `Item ${index + 1}: enter a description`,
            `Article ${index + 1} : saisissez une description`,
          );
        if (!Number.isInteger(Number(row.quantity)) || Number(row.quantity) < 1) {
          return t(
            `Item ${index + 1}: quantity must be a whole number, 1 or more`,
            `Article ${index + 1} : la quantité doit être un nombre entier, 1 ou plus`,
          );
        }
        if (row.unitPrice.trim() === "" || Number(row.unitPrice) < 0)
          return t(
            `Item ${index + 1}: enter a valid price`,
            `Article ${index + 1} : saisissez un prix valide`,
          );
      }
    } else if (chargeItems.length === 0) {
      return t(
        "This shipment has no charges. Apply the service pricing or add custom items",
        "Cette expédition n'a pas de frais. Appliquez la tarification du service ou ajoutez des articles personnalisés",
      );
    }

    if (discountNumber < 0 || taxNumber < 0)
      return t(
        "Discount and tax cannot be negative",
        "La remise et la taxe ne peuvent pas être négatives",
      );
    if (discountNumber > subtotal)
      return t(
        "The discount cannot be more than the subtotal",
        "La remise ne peut pas dépasser le sous-total",
      );

    return "";
  };

  const itemsPayload = () =>
    rows.map((row) => ({
      type: row.type,
      description: row.description.trim(),
      quantity: Number(row.quantity),
      unitPrice: Number(row.unitPrice),
    }));

  const submit = async (issue: boolean) => {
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
          discount: discountNumber,
          tax: taxNumber,
          issue,
        };

        if (billTo === "RECEIVER" && shipment) payload.customerId = shipment.receiverId;
        if (source === "custom") payload.items = itemsPayload();
        if (dueDate) payload.dueDate = dueDate;
        if (notes.trim()) payload.notes = notes.trim();

        const res = await api.post("/api/v1/invoices", payload);
        const created = res?.data?.data as Invoice;

        toast.success(
          issue
            ? t("Invoice created and issued", "Facture créée et émise")
            : t("Draft invoice saved", "Brouillon de facture enregistré"),
        );
        router.push(`${invoiceBasePath}/${created.id}`);
        return;
      }

      // ----- edit a draft: send only what changed -----
      if (!original) return;

      const payload: Record<string, unknown> = {};

      if (JSON.stringify(rows) !== originalRows) payload.items = itemsPayload();
      if (Number(discount) !== Number(original.discount)) payload.discount = discountNumber;
      if (Number(tax) !== Number(original.tax)) payload.tax = taxNumber;
      if (dueDate !== original.dueDate) payload.dueDate = dueDate || null;
      if (notes.trim() !== original.notes) payload.notes = notes.trim();

      if (Object.keys(payload).length === 0) {
        toast(t("No changes to save", "Aucune modification à enregistrer"));
        setSaving(false);
        return;
      }

      await api.patch(`/api/v1/invoices/${id}`, payload);
      toast.success(t("Invoice updated", "Facture mise à jour"));
      router.push(`${invoiceBasePath}/${id}`);
    } catch (error: any) {
      console.error("SAVE INVOICE ERROR:", error);
      toast.error(
        errorMessage(error, t("Failed to save invoice", "Échec de l'enregistrement de la facture")),
      );
    } finally {
      setSaving(false);
    }
  };

  const backHref = mode === "edit" && id ? `${invoiceBasePath}/${id}` : invoiceBasePath;
  const showRows = mode === "edit" || source === "custom";

  return (
    <FormShell
      embedded={embedded}
      mode={mode}
      eyebrow={t("Billing", "Facturation")}
      title={
        mode === "create"
          ? t("New Invoice", "Nouvelle facture")
          : t(
              `Edit ${invoice?.invoiceNumber ?? "Invoice"}`,
              `Modifier ${invoice?.invoiceNumber ?? "la facture"}`,
            )
      }
      subtitle={
        mode === "create"
          ? t(
              "Bill a shipment. The items are a snapshot of the charges, so later charge changes do not alter the invoice.",
              "Facturez une expédition. Les articles sont un instantané des frais : les modifications ultérieures des frais ne changent pas la facture.",
            )
          : blocked
            ? t(
                "Only a draft invoice can be edited.",
                "Seule une facture brouillon peut être modifiée.",
              )
            : t(
                "Change the items, discount, tax, due date or notes of this draft.",
                "Modifiez les articles, la remise, la taxe, l'échéance ou les notes de ce brouillon.",
              )
      }
      actions={
        <Link href={backHref} className={secondaryButton}>
          <ArrowLeft size={16} />
          {t("Back", "Retour")}
        </Link>
      }
    >
      {loading ? (
        <div className={formLoadingClass}>{t("Loading...", "Chargement...")}</div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit(false);
          }}
          className="space-y-6"
        >
          {mode === "create" && (
            <div className={sectionClass}>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                {t("Shipment and Customer", "Expédition et client")}
              </h2>

              <ShipmentPicker
                label={t("Shipment *", "Expédition *")}
                mode="any"
                value={shipmentRef}
                onChange={(picked) => {
                  setShipmentRef(picked);
                  setShipment(null);
                  if (picked) void loadShipment(picked.id);
                }}
              />

              {liveInvoice && (
                <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                  {t("This shipment already has invoice", "Cette expédition a déjà la facture")}{" "}
                  <strong>{liveInvoice.invoiceNumber}</strong> ({liveInvoice.status}
                  {t(
                    "). Cancel it first to create a new one.",
                    "). Annulez-la d'abord pour en créer une nouvelle.",
                  )}
                </p>
              )}

              {shipment && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-slate-700">{t("Bill to", "Facturer à")}</p>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(["SENDER", "RECEIVER"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setBillTo(type)}
                        className={`rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                          billTo === type
                            ? "border-blue-500 bg-blue-50 text-blue-700"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <span className="block text-xs uppercase text-slate-400">{type}</span>
                        <span className="font-semibold">
                          {type === "SENDER" ? shipment.sender?.name : shipment.receiver?.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Items */}
          <div className={sectionClass}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                {t("Items", "Articles")}
              </h2>

              {mode === "create" && shipment && (
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-sm font-medium">
                  {(["charges", "custom"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setSource(type)}
                      className={`rounded-lg px-3 py-1.5 transition ${
                        source === type ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                      }`}
                    >
                      {type === "charges"
                        ? t("Shipment charges", "Frais de l'expédition")
                        : t("Custom items", "Articles personnalisés")}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!showRows && (
              <>
                {!shipment ? (
                  <p className="text-sm text-slate-500">
                    {t(
                      "Select a shipment to see its charges.",
                      "Sélectionnez une expédition pour voir ses frais.",
                    )}
                  </p>
                ) : chargeItems.length === 0 ? (
                  <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                    {t(
                      "This shipment has no charges yet. Apply the service pricing from the Charges page, or switch to custom items.",
                      "Cette expédition n'a pas encore de frais. Appliquez la tarification du service depuis la page Frais, ou passez aux articles personnalisés.",
                    )}
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {chargeItems.map((charge) => (
                      <li key={charge.id} className="flex justify-between py-2.5">
                        <span className="text-slate-700">
                          <strong>{charge.type}</strong>
                          {charge.description
                            ? t(` · ${charge.description}`, ` · ${charge.description}`)
                            : ""}
                        </span>
                        <strong>{moneyText(charge.amount, currency)}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {showRows && (
              <div className="space-y-3">
                {rows.map((row, index) => (
                  <div key={index} className="rounded-xl border border-slate-200 p-3">
                    <div className="grid gap-3 sm:grid-cols-12">
                      <select
                        className={`${inputClass} mt-0 sm:col-span-2`}
                        disabled={blocked}
                        value={row.type}
                        onChange={(e) => updateRow(index, "type", e.target.value)}
                      >
                        {CHARGE_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                      <input
                        className={`${inputClass} mt-0 sm:col-span-5`}
                        placeholder={t("Description", "Description")}
                        disabled={blocked}
                        value={row.description}
                        onChange={(e) => updateRow(index, "description", e.target.value)}
                      />
                      <input
                        className={`${inputClass} mt-0 sm:col-span-1`}
                        type="number"
                        min="1"
                        step="1"
                        placeholder={t("Qty", "Qté")}
                        disabled={blocked}
                        value={row.quantity}
                        onChange={(e) => updateRow(index, "quantity", e.target.value)}
                      />
                      <input
                        className={`${inputClass} mt-0 sm:col-span-2`}
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={t("Unit price", "Prix unitaire")}
                        disabled={blocked}
                        value={row.unitPrice}
                        onChange={(e) => updateRow(index, "unitPrice", e.target.value)}
                      />
                      <div className="flex items-center justify-between gap-2 sm:col-span-2">
                        <span className="text-sm font-semibold text-slate-700">
                          {moneyText(rowAmount(row))}
                        </span>
                        <button
                          type="button"
                          disabled={blocked || rows.length === 1}
                          className="text-slate-400 hover:text-red-600 disabled:opacity-30"
                          onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                          aria-label={t("Remove item", "Retirer l'article")}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  className={secondaryButton}
                  disabled={blocked}
                  onClick={() => setRows((prev) => [...prev, emptyRow()])}
                >
                  <Plus size={16} />
                  {t("Add Item", "Ajouter un article")}
                </button>
              </div>
            )}
          </div>

          {/* Totals */}
          <div className={sectionClass}>
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
              {t("Totals and Terms", "Totaux et conditions")}
            </h2>

            <div className={formGridClass}>
              <Field label={t("Discount", "Remise")}>
                <input
                  className={inputClass}
                  type="number"
                  min="0"
                  step="0.01"
                  disabled={blocked}
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
              </Field>

              <Field label={t("Tax", "Taxe")}>
                <input
                  className={inputClass}
                  type="number"
                  min="0"
                  step="0.01"
                  disabled={blocked}
                  value={tax}
                  onChange={(e) => setTax(e.target.value)}
                />
              </Field>

              <Field label={t("Due Date", "Date d'échéance")}>
                <input
                  className={inputClass}
                  type="date"
                  disabled={blocked}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </Field>

              <div className="rounded-xl bg-slate-50 p-3 text-sm">
                <p className="flex justify-between text-slate-600">
                  <span>{t("Subtotal", "Sous-total")}</span>
                  <span>{moneyText(subtotal, currency)}</span>
                </p>
                <p className="flex justify-between text-slate-600">
                  <span>{t("Discount", "Remise")}</span>
                  <span>- {moneyText(discountNumber)}</span>
                </p>
                <p className="flex justify-between text-slate-600">
                  <span>{t("Tax", "Taxe")}</span>
                  <span>+ {moneyText(taxNumber)}</span>
                </p>
                <p className="mt-1 flex justify-between border-t border-slate-200 pt-1 text-base font-bold text-slate-900">
                  <span>{t("Total", "Total")}</span>
                  <span>{moneyText(total, currency)}</span>
                </p>
              </div>

              <div className="sm:col-span-2">
                <Field label={t("Notes", "Notes")}>
                  <textarea
                    className={inputClass}
                    rows={2}
                    disabled={blocked}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </Field>
              </div>
            </div>
          </div>

          <div className={formFooterClass}>
            {!embedded && (
              <Link href={backHref} className={secondaryButton}>
                {t("Cancel", "Annuler")}
              </Link>
            )}

            {mode === "create" ? (
              <>
                <button type="submit" disabled={saving} className={secondaryButton}>
                  {t("Save as Draft", "Enregistrer comme brouillon")}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  className={buttonClass}
                  onClick={() => void submit(true)}
                >
                  {saving
                    ? t("Saving...", "Enregistrement...")
                    : t("Create and Issue", "Créer et émettre")}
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
