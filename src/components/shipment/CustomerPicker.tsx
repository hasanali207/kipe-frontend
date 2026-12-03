"use client";

import api from "@/lib/axios";
import { inputClass, unwrapList, useDebounce } from "@/components/shared/crud-ui";
import { useEffect, useState } from "react";
import { Party } from "./shipment.shared";
import { useLang } from "../Homepages/LanguageProvider";

// Search-as-you-type customer selector (works for any number of customers)
export default function CustomerPicker({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: Party | null;
  onChange: (customer: Party | null) => void;
  disabled?: boolean;
}) {
  const { t } = useLang();

  const [term, setTerm] = useState("");
  const debounced = useDebounce(term, 300);
  const [results, setResults] = useState<Party[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setLoading(true);

    api
      .get("/api/v1/customers", {
        params: {
          page: 1,
          limit: 8,
          isActive: "true",
          searchTerm: debounced || undefined,
        },
      })
      .then((res) => {
        if (!cancelled) setResults(unwrapList(res));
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
            <p className="font-semibold text-slate-800">{value.name}</p>
            <p className="text-xs font-normal text-slate-500">
              {value.customerNumber ? `${value.customerNumber} · ` : ""}
              {value.phone}
              {value.city ? ` · ${value.city}` : ""}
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
              "Search name, phone or number...",
              "Rechercher nom, téléphone ou numéro...",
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
                  {t("No customers found.", "Aucun client trouvé.")}
                </p>
              )}

              {results.map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  className="block w-full px-3 py-2 text-left hover:bg-slate-50"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(customer);
                    setTerm("");
                    setOpen(false);
                  }}
                >
                  <p className="font-medium text-slate-800">{customer.name}</p>
                  <p className="text-xs font-normal text-slate-500">
                    {customer.customerNumber} · {customer.phone}
                    {customer.city ? ` · ${customer.city}` : ""}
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
