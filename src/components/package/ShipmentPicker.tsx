"use client";

import api from "@/lib/axios";
import { inputClass, unwrapList, useDebounce } from "@/components/shared/crud-ui";
import { ShipmentStatusBadge } from "@/components/shipment/shipment.shared";
import { useEffect, useState } from "react";
import { ShipmentRef, canEditPackages } from "./package.shared";
import { useLang } from "../Homepages/LanguageProvider";

const TRANSFER_BLOCKED = [
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
  "LOST",
  "ON_HOLD",
  "OUT_FOR_DELIVERY",
  "FAILED_DELIVERY",
];

const DELIVERY_ALLOWED = [
  "RECEIVED",
  "PROCESSING",
  "DISPATCHED",
  "IN_TRANSIT",
  "ARRIVED_AT_DESTINATION",
  "OUT_FOR_DELIVERY",
  "FAILED_DELIVERY",
  "DELAYED",
  "DAMAGED",
];

const matchesMode = (item: ShipmentRef, mode: "packages" | "any" | "transfer" | "delivery") => {
  if (mode === "any") return item.recordStatus !== "DRAFT";

  if (mode === "delivery") {
    return (
      (item.recordStatus === "BOOKED" || item.recordStatus === "CONFIRMED") &&
      DELIVERY_ALLOWED.includes(item.status)
    );
  }

  if (mode === "transfer") {
    return (
      item.recordStatus !== "DRAFT" &&
      item.recordStatus !== "CANCELLED" &&
      !TRANSFER_BLOCKED.includes(item.status)
    );
  }

  return canEditPackages(item);
};

// Search-as-you-type shipment selector (only shipments that still accept packages)
export default function ShipmentPicker({
  label,
  value,
  onChange,
  disabled,
  mode = "packages",
}: {
  label: string;
  value: ShipmentRef | null;
  onChange: (shipment: ShipmentRef | null) => void;
  disabled?: boolean;
  // packages: only shipments that still accept packages; any: every booked (non-draft) shipment
  mode?: "packages" | "any" | "transfer" | "delivery";
}) {
  const { t } = useLang();

  const [term, setTerm] = useState("");
  const debounced = useDebounce(term, 300);
  const [results, setResults] = useState<ShipmentRef[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setLoading(true);

    api
      .get("/api/v1/shipments", {
        params: { page: 1, limit: 10, searchTerm: debounced || undefined },
      })
      .then((res) => {
        if (!cancelled) {
          setResults(unwrapList(res).filter((item: ShipmentRef) => matchesMode(item, mode)));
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
  }, [debounced, open, mode]);

  return (
    <div className="relative text-sm font-medium text-slate-700">
      {label}

      {value ? (
        <div className="mt-1.5 flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
          <div>
            <p className="font-semibold text-slate-800">{value.trackingNumber}</p>
            <p className="text-xs font-normal text-slate-500">
              {value.originCity && value.destinationCity
                ? `${value.originCity} → ${value.destinationCity} · `
                : ""}
              {value.status.replaceAll("_", " ")}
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
              "Search tracking number, name, phone...",
              "Rechercher numéro de suivi, nom, téléphone...",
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
                  {mode === "any"
                    ? t("No booked shipment found.", "Aucune expédition réservée trouvée.")
                    : mode === "transfer"
                      ? t(
                          "No shipment found that can be transferred (booked, not finished, on hold or out for delivery).",
                          "Aucune expédition transférable trouvée (réservée, non terminée, en attente ou en cours de livraison).",
                        )
                      : mode === "delivery"
                        ? t(
                            "No shipment found that is ready for delivery (it must be received first, and not finished or on hold).",
                            "Aucune expédition prête pour la livraison trouvée (elle doit d'abord être reçue, et ne pas être terminée ni en attente).",
                          )
                        : t(
                            "No shipment found that still accepts packages (booked, received or processing).",
                            "Aucune expédition acceptant encore des colis trouvée (réservée, reçue ou en traitement).",
                          )}
                </p>
              )}

              {results.map((shipment) => (
                <button
                  key={shipment.id}
                  type="button"
                  className="block w-full px-3 py-2 text-left hover:bg-slate-50"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(shipment);
                    setTerm("");
                    setOpen(false);
                  }}
                >
                  <p className="flex items-center gap-2 font-medium text-slate-800">
                    {shipment.trackingNumber}
                    <ShipmentStatusBadge value={shipment.status} />
                  </p>
                  <p className="text-xs font-normal text-slate-500">
                    {shipment.sender?.name} → {shipment.receiver?.name} · {shipment.originCity} →{" "}
                    {shipment.destinationCity}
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
