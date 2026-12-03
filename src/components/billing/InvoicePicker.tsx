"use client";

import api from "@/lib/axios";
import { inputClass, unwrapList, useDebounce } from "@/components/shared/crud-ui";
import { moneyText } from "@/components/shipment/shipment.shared";
import { useEffect, useState } from "react";
import { Invoice, InvoiceStatusBadge } from "./billing.shared";
import { useLang } from "../Homepages/LanguageProvider";

// Search-as-you-type selector for invoices that still expect money
export default function InvoicePicker({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: Invoice | null;
  onChange: (invoice: Invoice | null) => void;
  disabled?: boolean;
}) {
  const { t } = useLang();

  const [term, setTerm] = useState("");
  const debounced = useDebounce(term, 300);
  const [results, setResults] = useState<Invoice[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setLoading(true);

    api
      .get("/api/v1/invoices", {
        params: { page: 1, limit: 10, searchTerm: debounced || undefined },
      })
      .then((res) => {
        if (!cancelled) {
          setResults(
            unwrapList(res).filter(
              (item: Invoice) => item.status === "ISSUED" || item.status === "PARTIALLY_PAID",
            ),
          );
        }
      })
      .catch(() => {
        if (!cancelled) setResults([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debounced, open]);

  return (
    <div className="relative text-sm font-medium text-slate-700">
      {label}

      {value ? (
        <div className="mt-1.5 flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
          <div>
            <p className="font-semibold text-slate-800">{value.invoiceNumber}</p>
            <p className="text-xs font-normal text-slate-500">
              {value.customer?.name} {t("· balance", "· solde")}{" "}
              {moneyText(value.balance, value.currency)}
            </p>
          </div>

          {!disabled && (
            <button
              type="button"
              className="text-xs font-semibold text-blue-600 hover:underline"
              onClick={() => onChange(null)}
            >
              {t("Change", "Changer")}
            </button>
          )}
        </div>
      ) : (
        <>
          <input
            className={inputClass}
            placeholder={t(
              "Search invoice number, tracking number, customer...",
              "Rechercher numéro de facture, numéro de suivi, client...",
            )}
            value={term}
            disabled={disabled}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onChange={(e) => {
              setTerm(e.target.value);
              setOpen(true);
            }}
          />

          {open && (
            <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
              {loading && (
                <p className="px-3 py-2 text-xs font-normal text-slate-500">
                  {t("Searching...", "Recherche...")}
                </p>
              )}

              {!loading && results.length === 0 && (
                <p className="px-3 py-2 text-xs font-normal text-slate-500">
                  {t(
                    "No issued invoice with a balance found.",
                    "Aucune facture émise avec un solde trouvée.",
                  )}
                </p>
              )}

              {results.map((invoice) => (
                <button
                  key={invoice.id}
                  type="button"
                  className="block w-full px-3 py-2 text-left hover:bg-slate-50"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(invoice);
                    setTerm("");
                    setOpen(false);
                  }}
                >
                  <p className="flex items-center gap-2 font-medium text-slate-800">
                    {invoice.invoiceNumber}
                    <InvoiceStatusBadge value={invoice.status} />
                  </p>
                  <p className="text-xs font-normal text-slate-500">
                    {invoice.customer?.name} · {invoice.shipment?.trackingNumber}{" "}
                    {t("· balance", "· solde")} {moneyText(invoice.balance, invoice.currency)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
