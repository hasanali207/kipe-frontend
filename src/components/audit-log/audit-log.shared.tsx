"use client";

import { useLang } from "../Homepages/LanguageProvider";

// Change this one line if your dashboard route prefix is different.
export const AUDIT_LOG_BASE_PATH = "/dashboard/audit-logs";

export type AuditLog = {
  id: string;
  userId: string;
  action: string;
  entity: string;
  entityId: string;
  oldData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
  reason?: string | null;
  createdAt: string;
  user?: { id: string; name: string; email: string; role: string } | null;
};

export type Facet = { value: string; count: number };

// Where a record can be opened (only for entities that have a page)
export const entityHref = (entity: string, id: string): string | null => {
  const map: Record<string, string> = {
    Shipment: `/dashboard/shipments/${id}`,
    Invoice: `/dashboard/invoices/${id}`,
    Customer: `/dashboard/customers/${id}/edit`,
    Branch: `/dashboard/branches/${id}/edit`,
    WarehouseLocation: `/dashboard/warehouse-locations/${id}/edit`,
    ServiceType: `/dashboard/service-types/${id}/edit`,
    Package: `/dashboard/packages/${id}/edit`,
    Payment: `/dashboard/payments/${id}/edit`,
    ChargeItem: `/dashboard/charges/${id}/edit`,
    NotificationTemplate: `/dashboard/notification-templates/${id}/edit`,
    QuoteRequest: `/dashboard/quotes?id=${id}`,
    AccountRequest: `/dashboard/account-requests?id=${id}`,
    User: `/dashboard/users`,
  };

  return map[entity] ?? null;
};

const ACTION_STYLES: Record<string, string> = {
  CREATE: "bg-emerald-50 text-emerald-700",
  UPDATE: "bg-blue-50 text-blue-700",
  DELETE: "bg-red-50 text-red-700",
  CANCEL: "bg-amber-50 text-amber-700",
  REVERSE: "bg-amber-50 text-amber-700",
  PURGE: "bg-red-100 text-red-800",
};

export function ActionBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        ACTION_STYLES[value] || "bg-slate-100 text-slate-600"
      }`}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}

const show = (value: unknown) =>
  value === undefined
    ? "—"
    : value === null
      ? "null"
      : typeof value === "string"
        ? value
        : JSON.stringify(value);

// Field by field: old value, new value, changed ones highlighted
export function DataDiff({
  oldData,
  newData,
}: {
  oldData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
}) {
  const { t } = useLang();

  const keys = [
    ...new Set([...Object.keys(oldData ?? {}), ...Object.keys(newData ?? {})]),
  ];

  if (keys.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        {t(
          "No values were recorded for this entry.",
          "Aucune valeur n'a été enregistrée pour cette entrée.",
        )}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full min-w-[480px] text-left text-xs">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50 uppercase text-slate-500">
            <th className="px-3 py-2">{t("Field", "Champ")}</th>
            <th className="px-3 py-2">{t("Old", "Ancien")}</th>
            <th className="px-3 py-2">{t("New", "Nouveau")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {keys.map((key) => {
            const before = oldData?.[key];
            const after = newData?.[key];
            const changed = oldData && newData && show(before) !== show(after);

            return (
              <tr key={key} className={changed ? "bg-amber-50/60" : ""}>
                <td className="px-4 py-2 font-medium text-slate-700">{key}</td>
                <td className="break-all px-4 py-2 text-slate-500">
                  {show(before)}
                </td>
                <td className="break-all px-4 py-2 text-slate-800">
                  {show(after)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
