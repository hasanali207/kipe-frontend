"use client";

import { inputClass, secondaryButton } from "@/components/shared/crud-ui";
import api from "@/lib/axios";
import toast from "react-hot-toast";

// Change these lines if your dashboard route prefix is different.
export const OVERVIEW_PATH = "/dashboard/overview";
export const REPORTS_PATH = "/dashboard/reports";

const DAY_MS = 24 * 60 * 60 * 1000;

export const ymd = (date: Date) => date.toISOString().slice(0, 10);

export const rangeFromDays = (days: number) => ({
  from: ymd(new Date(Date.now() - (days - 1) * DAY_MS)),
  to: ymd(new Date()),
});

// From / to dates with quick presets (last 7, 30, 90 days)
export function RangeFilter({
  from,
  to,
  onChange,
}: {
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      {[7, 30, 90].map((days) => {
        const preset = rangeFromDays(days);
        const active = preset.from === from && preset.to === to;

        return (
          <button
            key={days}
            type="button"
            onClick={() => onChange(preset)}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
              active
                ? "bg-blue-600 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {days} days
          </button>
        );
      })}

      <input
        className={`${inputClass} mt-0 w-auto`}
        type="date"
        value={from}
        max={to}
        title="From"
        onChange={(e) =>
          e.target.value && onChange({ from: e.target.value, to })
        }
      />
      <span className="text-slate-400">to</span>
      <input
        className={`${inputClass} mt-0 w-auto`}
        type="date"
        value={to}
        min={from}
        title="To"
        onChange={(e) =>
          e.target.value && onChange({ from, to: e.target.value })
        }
      />
    </div>
  );
}

// Downloads the CSV of a report (same filters as the screen)
// ---------------------------------------------------------------------
// CSV export, built in the browser from the same report endpoints
// ---------------------------------------------------------------------

type Cell = string | number | null | undefined;

// quotes when needed; text starting with = + - @ is prefixed so Excel does not run it as a formula
const csvCell = (value: Cell) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return String(value);

  const text = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const toCsv = (headers: string[], rows: Cell[][]) =>
  [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");

const day = (value?: string | null) =>
  value ? String(value).slice(0, 10) : "";
const label = (value: string) => value.replaceAll("_", " ");

async function buildCsv(
  params: Record<string, unknown>,
): Promise<{ name: string; csv: string }> {
  const { report, revenueGroupBy, ...filters } = params;

  if (report === "shipments") {
    const res = await api.get("/api/v1/reports/shipments", { params: filters });
    const data = res.data.data;

    return {
      name: `shipments-by-${data.groupBy}`,
      csv: toCsv(
        ["Group", "Shipments", "Packages", "Weight (kg)", "Declared value"],
        [
          ...data.rows.map((row: any) => [
            row.label,
            row.shipments,
            row.packages,
            row.weight,
            row.declaredValue,
          ]),
          [
            "TOTAL",
            data.totals.shipments,
            data.totals.packages,
            data.totals.weight,
            data.totals.declaredValue,
          ],
        ],
      ),
    };
  }

  if (report === "exceptions") {
    const res = await api.get("/api/v1/reports/exceptions", {
      params: { ...filters, all: "true" },
    });
    const rows: any[] = res.data.data;

    return {
      name: `${String(filters.type ?? "exceptions")}-shipments`,
      csv: toCsv(
        [
          "Tracking",
          "Status",
          "Sender",
          "Sender phone",
          "Receiver",
          "Receiver phone",
          "From",
          "To",
          "Booked",
          "Expected",
          "Delivered",
          "Days late",
          "Current branch",
        ],
        rows.map((row) => [
          row.trackingNumber,
          label(row.status),
          row.sender?.name,
          row.sender?.phone,
          row.receiver?.name,
          row.receiver?.phone,
          row.originCity,
          row.destinationCity,
          day(row.bookingDate),
          day(row.expectedDeliveryDate),
          day(row.deliveredAt),
          row.daysLate,
          row.currentBranch?.name,
        ]),
      ),
    };
  }

  if (report === "revenue") {
    const res = await api.get("/api/v1/reports/revenue", {
      params: { ...filters, groupBy: revenueGroupBy },
    });
    const data = res.data.data;

    return {
      name: `revenue-by-${data.groupBy}`,
      csv: toCsv(
        ["Group", "Billed", "Collected", "Outstanding"],
        [
          ...data.rows.map((row: any) => [
            row.label,
            row.billed,
            row.collected,
            row.outstanding,
          ]),
          ["TOTAL", data.totals.billed, data.totals.collected, ""],
        ],
      ),
    };
  }

  // outstanding (date range does not apply)
  const res = await api.get("/api/v1/reports/outstanding", {
    params: { customerId: filters.customerId, all: "true" },
  });
  const rows: any[] = res.data.data;

  return {
    name: "outstanding-payments",
    csv: toCsv(
      [
        "Invoice",
        "Customer",
        "Phone",
        "Tracking",
        "Issued",
        "Due",
        "Days overdue",
        "Total",
        "Paid",
        "Balance",
      ],
      rows.map((row) => [
        row.invoiceNumber,
        row.customer?.name,
        row.customer?.phone,
        row.shipment?.trackingNumber,
        day(row.issueDate),
        day(row.dueDate),
        row.daysOverdue,
        row.total,
        row.paid,
        row.balance,
      ]),
    ),
  };
}

export async function downloadCsv(params: Record<string, unknown>) {
  try {
    const { name, csv } = await buildCsv(params);

    // BOM so Excel opens it as UTF-8
    const url = URL.createObjectURL(
      new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");

    link.href = url;
    link.download = `${name}-${ymd(new Date())}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    toast.success("CSV downloaded");
  } catch (error: any) {
    toast.error(
      error?.response?.status === 400
        ? "Too many records. Narrow the dates."
        : "Failed to export the report",
    );
  }
}

export function ExportButtons({
  onExport,
  exporting,
}: {
  onExport: () => void;
  exporting: boolean;
}) {
  return (
    <div className="flex gap-2 print:hidden">
      <button
        type="button"
        className={secondaryButton}
        disabled={exporting}
        onClick={onExport}
      >
        {exporting ? "Exporting..." : "Export CSV"}
      </button>
      <button
        type="button"
        className={secondaryButton}
        onClick={() => window.print()}
      >
        Print / PDF
      </button>
    </div>
  );
}

// Horizontal bars (status breakdown, group totals ...)
export function HBarList({
  rows,
  empty = "No data for this range.",
}: {
  rows: { label: string; value: number; color?: string }[];
  empty?: string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.value));

  if (rows.length === 0)
    return <p className="text-sm text-slate-500">{empty}</p>;

  return (
    <ul className="space-y-2.5">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-slate-700">{row.label}</span>
            <strong className="text-slate-900">
              {row.value.toLocaleString()}
            </strong>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full"
              style={{
                width: `${(row.value / max) * 100}%`,
                backgroundColor: row.color || "#3B82F6",
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

// Two bars per day: booked and delivered
export function TrendChart({
  data,
}: {
  data: { date: string; booked: number; delivered: number }[];
}) {
  const max = Math.max(
    1,
    ...data.flatMap((item) => [item.booked, item.delivered]),
  );

  return (
    <div>
      <div className="flex h-40 items-end gap-px">
        {data.map((item) => (
          <div
            key={item.date}
            className="flex h-full min-w-[3px] flex-1 items-end justify-center gap-px"
            title={`${item.date}: ${item.booked} booked, ${item.delivered} delivered`}
          >
            <div
              className="w-1/2 rounded-t bg-blue-500"
              style={{ height: `${(item.booked / max) * 100}%` }}
            />
            <div
              className="w-1/2 rounded-t bg-emerald-500"
              style={{ height: `${(item.delivered / max) * 100}%` }}
            />
          </div>
        ))}
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
        <span>{data[0]?.date}</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-blue-500" /> Booked
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-emerald-500" /> Delivered
          </span>
        </span>
        <span>{data[data.length - 1]?.date}</span>
      </div>
    </div>
  );
}
