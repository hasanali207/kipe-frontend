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
import { moneyText } from "@/components/shipment/shipment.shared";
import { toIsoFromLocal } from "@/components/tracking-event/tracking-event.shared";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  Invoice,
  PAYMENT_BASE_PATH,
  PAYMENT_METHODS,
  Payment,
  methodLabel,
} from "./billing.shared";
import InvoicePicker from "./InvoicePicker";
import { useLang } from "../Homepages/LanguageProvider";

type FormState = {
  method: string;
  amount: string;
  paymentDate: string;
  reference: string;
  notes: string;
};

const initialForm: FormState = {
  method: "CASH",
  amount: "",
  paymentDate: "",
  reference: "",
  notes: "",
};

const generateKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

// Create = record a payment. Edit = correct the reference / notes (amount never changes).
export default function PaymentForm({ mode, embedded = false, onSuccess }: CrudFormProps) {
  const { t } = useLang();
  const paymentBasePath = useDashboardPath(PAYMENT_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = mode === "edit" ? String(params?.id ?? "") : "";
  const presetInvoiceId = mode === "create" ? searchParams.get("invoiceId") : null;

  // same key on a retry means the payment is never recorded twice
  const idempotencyKey = useRef(generateKey());

  const [form, setForm] = useState<FormState>(initialForm);
  const [original, setOriginal] = useState<{ reference: string; notes: string } | null>(null);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(mode === "edit" || Boolean(presetInvoiceId));
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const pickInvoice = (picked: Invoice | null) => {
    setInvoice(picked);
    // suggest the full balance
    set("amount", picked ? String(Number(picked.balance)) : "");
  };

  useEffect(() => {
    if (!presetInvoiceId) return;

    let cancelled = false;

    api
      .get(`/api/v1/invoices/${presetInvoiceId}`)
      .then((res) => {
        if (cancelled) return;
        const data = res?.data?.data as Invoice;
        setInvoice(data);
        setForm((prev) => ({ ...prev, amount: String(Number(data.balance)) }));
      })
      .catch(() => {
        if (!cancelled)
          toast.error(t("Failed to load the invoice", "Échec du chargement de la facture"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [presetInvoiceId, t]);

  useEffect(() => {
    if (mode !== "edit" || !id) return;

    let cancelled = false;

    api
      .get(`/api/v1/payments/${id}`)
      .then((res) => {
        if (cancelled) return;
        const data = res?.data?.data as Payment;

        setPayment(data);
        setForm((prev) => ({ ...prev, reference: data.reference ?? "", notes: data.notes ?? "" }));
        setOriginal({ reference: data.reference ?? "", notes: data.notes ?? "" });
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(error, t("Failed to load payment", "Échec du chargement du paiement")),
          );
          router.push(paymentBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, id, router, t, paymentBasePath]);

  const balance = invoice ? Number(invoice.balance) : 0;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSaving(true);

    try {
      if (mode === "create") {
        const amount = Number(form.amount);

        if (!invoice) {
          toast.error(t("Select the invoice", "Sélectionnez la facture"));
          setSaving(false);
          return;
        }

        if (form.amount.trim() === "" || Number.isNaN(amount) || amount <= 0) {
          toast.error(t("Enter an amount greater than 0", "Saisissez un montant supérieur à 0"));
          setSaving(false);
          return;
        }

        if (amount > balance) {
          toast.error(
            t(
              `The amount is more than the balance (${moneyText(balance, invoice.currency)})`,
              `Le montant dépasse le solde (${moneyText(balance, invoice.currency)})`,
            ),
          );
          setSaving(false);
          return;
        }

        const payload: Record<string, unknown> = {
          invoiceId: invoice.id,
          method: form.method,
          amount,
          idempotencyKey: idempotencyKey.current,
        };

        if (form.paymentDate) payload.paymentDate = toIsoFromLocal(form.paymentDate);
        if (form.reference.trim()) payload.reference = form.reference.trim();
        if (form.notes.trim()) payload.notes = form.notes.trim();

        await api.post("/api/v1/payments", payload);
        toast.success(t("Payment recorded", "Paiement enregistré"));
        router.push(`${paymentBasePath}?invoiceId=${invoice.id}`);
        return;
      }

      if (!original) return;

      const payload: Record<string, unknown> = {};

      if (form.reference.trim() !== original.reference) payload.reference = form.reference.trim();
      if (form.notes.trim() !== original.notes) payload.notes = form.notes.trim();

      if (Object.keys(payload).length === 0) {
        toast(t("No changes to save", "Aucune modification à enregistrer"));
        setSaving(false);
        return;
      }

      await api.patch(`/api/v1/payments/${id}`, payload);
      toast.success(t("Payment updated", "Paiement mis à jour"));
      router.push(paymentBasePath);
    } catch (error: any) {
      console.error("SAVE PAYMENT ERROR:", error);
      toast.error(
        errorMessage(error, t("Failed to save payment", "Échec de l'enregistrement du paiement")),
      );
    } finally {
      setSaving(false);
    }
  };

  const listHref =
    invoice && mode === "create" ? `${paymentBasePath}?invoiceId=${invoice.id}` : paymentBasePath;

  return (
    <FormShell
      embedded={embedded}
      mode={mode}
      eyebrow={t("Billing", "Facturation")}
      title={
        mode === "create"
          ? t("Record Payment", "Enregistrer un paiement")
          : t(
              `Edit ${payment?.paymentNumber ?? "Payment"}`,
              `Modifier ${payment?.paymentNumber ?? "le paiement"}`,
            )
      }
      subtitle={
        mode === "create"
          ? t(
              "Record money received on an issued invoice.",
              "Enregistrez une somme reçue sur une facture émise.",
            )
          : t(
              "Only the reference and notes can be corrected. The amount, invoice and method never change - reverse the payment instead.",
              "Seules la référence et les notes peuvent être corrigées. Le montant, la facture et la méthode ne changent jamais - annulez plutôt le paiement.",
            )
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
            {mode === "create" ? (
              <>
                <div className="sm:col-span-2">
                  <InvoicePicker
                    label={t("Invoice *", "Facture *")}
                    value={invoice}
                    onChange={pickInvoice}
                  />
                </div>

                {invoice && (
                  <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 text-sm sm:col-span-2">
                    <div>
                      <p className="text-xs text-slate-400">{t("Total", "Total")}</p>
                      <p className="font-semibold text-slate-800">
                        {moneyText(invoice.total, invoice.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">{t("Paid", "Payé")}</p>
                      <p className="font-semibold text-slate-800">
                        {moneyText(invoice.paidAmount, invoice.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">{t("Balance", "Solde")}</p>
                      <p className="font-semibold text-emerald-700">
                        {moneyText(invoice.balance, invoice.currency)}
                      </p>
                    </div>
                  </div>
                )}

                <Field label={t("Method *", "Méthode *")}>
                  <select
                    className={inputClass}
                    value={form.method}
                    onChange={(e) => set("method", e.target.value)}
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {methodLabel(method)}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label={t("Amount *", "Montant *")}
                  hint={
                    invoice
                      ? t(
                          `Up to the balance ${moneyText(balance, invoice.currency)}.`,
                          `Jusqu'au solde ${moneyText(balance, invoice.currency)}.`,
                        )
                      : undefined
                  }
                >
                  <input
                    className={inputClass}
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={form.amount}
                    onChange={(e) => set("amount", e.target.value)}
                  />
                </Field>

                <Field
                  label={t("Payment Date", "Date de paiement")}
                  hint={t(
                    "Empty = now. Cannot be in the future.",
                    "Vide = maintenant. Ne peut pas être dans le futur.",
                  )}
                >
                  <input
                    className={inputClass}
                    type="datetime-local"
                    value={form.paymentDate}
                    onChange={(e) => set("paymentDate", e.target.value)}
                  />
                </Field>
              </>
            ) : (
              <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600 sm:col-span-2">
                <strong className="text-slate-800">{payment?.invoice?.invoiceNumber}</strong> ·{" "}
                {payment ? methodLabel(payment.method) : ""} ·{" "}
                {payment ? moneyText(payment.amount, payment.invoice?.currency) : ""}
              </div>
            )}

            <Field
              label={t("Reference", "Référence")}
              hint={t(
                "Receipt number, bank slip, mobile money transaction id, cheque number.",
                "Numéro de reçu, bordereau bancaire, identifiant de transaction mobile money, numéro de chèque.",
              )}
            >
              <input
                className={inputClass}
                value={form.reference}
                onChange={(e) => set("reference", e.target.value)}
              />
            </Field>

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
                  ? t("Record Payment", "Enregistrer un paiement")
                  : t("Save Changes", "Enregistrer les modifications")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
