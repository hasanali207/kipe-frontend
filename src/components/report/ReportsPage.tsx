"use client";

import api from "@/lib/axios";
import {
  Meta,
  PageHeader,
  Pagination,
  cardClass,
  emptyMeta,
  errorMessage,
  formatDate,
  inputClass,
  unwrapList,
  unwrapMeta,
} from "@/components/shared/crud-ui";
import { SHIPMENT_BASE_PATH, ShipmentStatusBadge, moneyText } from "@/components/shipment/shipment.shared";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ExportButtons, RangeFilter, downloadCsv, rangeFromDays } from "./report.shared";

type Range = { from: string; to: string };

const TABS = [
  { key: "shipments", label: "Shipment Volume" },
  { key: "exceptions", label: "Exceptions" },
  { key: "revenue", label: "Revenue" },
  { key: "outstanding", label: "Outstanding" },
] as const;

type Tab = (typeof TABS)[number]["key"];

const SHIPMENT_GROUPS = [
  ["day", "By day"],
  ["week", "By week"],
  ["month", "By month"],
  ["status", "By status"],
  ["originBranch", "By origin branch"],
  ["destinationBranch", "By destination branch"],
  ["destinationCity", "By destination city"],
  ["serviceType", "By service type"],
  ["cargoMode", "By cargo mode"],
] as const;

const EXCEPTION_TYPES = [
  ["exceptions", "Exceptions (hold, delayed, failed, damaged, lost, returned)"],
  ["delayed", "Delayed"],
  ["overdue", "Overdue (past expected date)"],
  ["returned", "Returned"],
  ["delivered", "Delivered"],
] as const;

const REVENUE_GROUPS = [
  ["day", "By day"],
  ["month", "By month"],
  ["method", "By payment method"],
  ["customer", "By customer (top 20)"],
] as const;

const TIME_GROUPS = ["day", "week", "month"];

const th = "px-3 py-3";
const headRow = "border-y border-slate-100 bg-slate-50 text-xs uppercase text-slate-500 print:bg-white";

function Stat({ label, value, tone = "text-slate-900" }: { label: string; value: string; tone?: string }) {
  return (
    <div className={cardClass}>
      <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
      <p className={`mt-2 text-xl font-bold ${tone}`}>{value}</p>
    </div>
  );
}

// =====================================================================
// SHIPMENT VOLUME
// =====================================================================
function ShipmentsTab({ range }: { range: Range }) {
  const [groupBy, setGroupBy] = useState("day");
  const [status, setStatus] = useState("");
  const [cargoMode, setCargoMode] = useState("");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const params = {
    ...range,
    groupBy,
    status: status || undefined,
    cargoMode: cargoMode || undefined,
  };

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/reports/shipments", { params });
      setData(res?.data?.data);
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to load the report"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range.from, range.to, groupBy, status, cargoMode]);

  useEffect(() => {
    void load();
  }, [load]);

  const max = Math.max(1, ...(data?.rows ?? []).map((row: any) => row.shipments));

  return (
    <div className="space-y-6">
      <div className={`${cardClass} flex flex-wrap items-center justify-between gap-3 print:hidden`}>
        <div className="grid flex-1 gap-3 sm:grid-cols-3">
          <select className={`${inputClass} mt-0`} value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
            {SHIPMENT_GROUPS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select className={`${inputClass} mt-0`} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {["BOOKED", "RECEIVED", "PROCESSING", "DISPATCHED", "IN_TRANSIT", "ARRIVED_AT_DESTINATION", "OUT_FOR_DELIVERY", "DELIVERED", "ON_HOLD", "DELAYED", "FAILED_DELIVERY", "DAMAGED", "LOST", "RETURNED", "CANCELLED"].map((s) => (
              <option key={s} value={s}>
                {s.replaceAll("_", " ")}
              </option>
            ))}
          </select>
          <select className={`${inputClass} mt-0`} value={cargoMode} onChange={(e) => setCargoMode(e.target.value)}>
            <option value="">All cargo modes</option>
            {["AIR", "SEA", "ROAD", "MULTIMODAL"].map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <ExportButtons
          exporting={exporting}
          onExport={async () => {
            setExporting(true);
            await downloadCsv({ report: "shipments", ...params });
            setExporting(false);
          }}
        />
      </div>

      {data && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Shipments" value={data.totals.shipments.toLocaleString()} />
          <Stat label="Packages" value={data.totals.packages.toLocaleString()} />
          <Stat label="Weight" value={`${data.totals.weight.toLocaleString()} kg`} />
          <Stat label="Declared value" value={moneyText(data.totals.declaredValue)} />
        </div>
      )}

      <div className={cardClass}>
        <div className={`overflow-x-auto transition-opacity ${loading ? "opacity-50" : ""}`}>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className={headRow}>
                <th className={th}>{SHIPMENT_GROUPS.find(([v]) => v === groupBy)?.[1].replace("By ", "")}</th>
                <th className={`${th} text-right`}>Shipments</th>
                <th className={`${th} text-right`}>Packages</th>
                <th className={`${th} text-right`}>Weight (kg)</th>
                <th className={`${th} text-right`}>Declared value</th>
                {TIME_GROUPS.includes(groupBy) || true ? <th className={`${th} w-40 print:hidden`}> </th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.rows ?? []).map((row: any) => (
                <tr key={row.key}>
                  <td className="px-3 py-3 font-medium text-slate-800">{row.label}</td>
                  <td className="px-3 py-3 text-right">{row.shipments.toLocaleString()}</td>
                  <td className="px-3 py-3 text-right">{row.packages.toLocaleString()}</td>
                  <td className="px-3 py-3 text-right">{row.weight.toLocaleString()}</td>
                  <td className="px-3 py-3 text-right">{moneyText(row.declaredValue)}</td>
                  <td className="px-3 py-3 print:hidden">
                    <div className="h-2 rounded-full bg-slate-100">
                      <div className="h-2 rounded-full bg-blue-500" style={{ width: `${(row.shipments / max) * 100}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && (data?.rows?.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No shipments in this range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// EXCEPTIONS (delivered, delayed, overdue, returned, exceptions)
// =====================================================================
function ExceptionsTab({ range }: { range: Range }) {
  const [type, setType] = useState("exceptions");
  const [rows, setRows] = useState<any[]>([]);
  const [summary, setSummary] = useState<{ status: string; count: number }[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => setPage(1), [range.from, range.to, type]);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/reports/exceptions", { params: { ...range, type, page, limit } });
      setRows(unwrapList(res));
      setMeta(unwrapMeta(res, page, limit));
      setSummary(res?.data?.meta?.summary ?? []);
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to load the report"));
    } finally {
      setLoading(false);
    }
  }, [range, type, page, limit]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className={`${cardClass} flex flex-wrap items-center justify-between gap-3 print:hidden`}>
        <select className={`${inputClass} mt-0 max-w-md`} value={type} onChange={(e) => setType(e.target.value)}>
          {EXCEPTION_TYPES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <ExportButtons
          exporting={exporting}
          onExport={async () => {
            setExporting(true);
            await downloadCsv({ report: "exceptions", ...range, type });
            setExporting(false);
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <strong className="text-slate-900">{meta.total.toLocaleString()} shipments</strong>
        {summary.map((item) => (
          <span key={item.status} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium">
            {item.status.replaceAll("_", " ")}: {item.count}
          </span>
        ))}
      </div>

      <div className={cardClass}>
        <div className={`overflow-x-auto transition-opacity ${loading ? "opacity-50" : ""}`}>
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead>
              <tr className={headRow}>
                <th className={th}>Tracking</th>
                <th className={th}>Status</th>
                <th className={th}>Sender → Receiver</th>
                <th className={th}>Route</th>
                <th className={th}>Booked</th>
                <th className={th}>Expected</th>
                <th className={th}>Delivered</th>
                <th className={`${th} text-right`}>Days late</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-3 py-3">
                    <Link href={`${SHIPMENT_BASE_PATH}/${row.id}`} className="font-semibold text-blue-700 hover:underline">
                      {row.trackingNumber}
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <ShipmentStatusBadge value={row.status} />
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-slate-800">{row.sender?.name}</p>
                    <p className="text-xs text-slate-500">→ {row.receiver?.name}</p>
                  </td>
                  <td className="px-3 py-3 text-slate-700">
                    {row.originCity} → {row.destinationCity}
                  </td>
                  <td className="px-3 py-3">{formatDate(row.bookingDate)}</td>
                  <td className="px-3 py-3">{formatDate(row.expectedDeliveryDate)}</td>
                  <td className="px-3 py-3">{formatDate(row.deliveredAt)}</td>
                  <td className={`px-3 py-3 text-right font-semibold ${row.daysLate > 0 ? "text-red-600" : "text-slate-500"}`}>
                    {row.daysLate}
                  </td>
                </tr>
              ))}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    Nothing to report for this range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="print:hidden">
          <Pagination
            meta={meta}
            disabled={loading}
            onPageChange={setPage}
            onLimitChange={(value) => {
              setLimit(value);
              setPage(1);
            }}
          />
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// REVENUE
// =====================================================================
function RevenueTab({ range }: { range: Range }) {
  const [groupBy, setGroupBy] = useState("day");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/reports/revenue", { params: { ...range, groupBy } });
      setData(res?.data?.data);
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to load the report"));
    } finally {
      setLoading(false);
    }
  }, [range, groupBy]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className={`${cardClass} flex flex-wrap items-center justify-between gap-3 print:hidden`}>
        <select className={`${inputClass} mt-0 max-w-xs`} value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
          {REVENUE_GROUPS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <ExportButtons
          exporting={exporting}
          onExport={async () => {
            setExporting(true);
            await downloadCsv({ report: "revenue", ...range, revenueGroupBy: groupBy });
            setExporting(false);
          }}
        />
      </div>

      {data && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Billed (issued invoices)" value={moneyText(data.totals.billed)} />
          <Stat label="Collected (payments)" value={moneyText(data.totals.collected)} tone="text-emerald-600" />
          <Stat label="Outstanding right now" value={moneyText(data.totals.outstandingNow)} tone="text-red-600" />
        </div>
      )}

      <div className={cardClass}>
        <div className={`overflow-x-auto transition-opacity ${loading ? "opacity-50" : ""}`}>
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className={headRow}>
                <th className={th}>{REVENUE_GROUPS.find(([v]) => v === groupBy)?.[1].replace("By ", "")}</th>
                <th className={`${th} text-right`}>Billed</th>
                <th className={`${th} text-right`}>Collected</th>
                {groupBy === "customer" && <th className={`${th} text-right`}>Outstanding</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.rows ?? []).map((row: any) => (
                <tr key={row.key}>
                  <td className="px-3 py-3 font-medium text-slate-800">{row.label}</td>
                  <td className="px-3 py-3 text-right">{row.billed === null ? "—" : moneyText(row.billed)}</td>
                  <td className="px-3 py-3 text-right text-emerald-700">{moneyText(row.collected)}</td>
                  {groupBy === "customer" && (
                    <td className="px-3 py-3 text-right text-red-600">{moneyText(row.outstanding)}</td>
                  )}
                </tr>
              ))}
              {!loading && (data?.rows?.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                    No billing in this range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// OUTSTANDING PAYMENTS (aging)
// =====================================================================
function OutstandingTab() {
  const [rows, setRows] = useState<any[]>([]);
  const [info, setInfo] = useState<any>(null);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/reports/outstanding", { params: { page, limit } });
      setRows(unwrapList(res));
      setMeta(unwrapMeta(res, page, limit));
      setInfo(res?.data?.meta);
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to load the report"));
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">All unpaid invoices as of today (the date range does not apply).</p>

        <ExportButtons
          exporting={exporting}
          onExport={async () => {
            setExporting(true);
            await downloadCsv({ report: "outstanding" });
            setExporting(false);
          }}
        />
      </div>

      {info && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Stat label="Unpaid invoices" value={info.totals.invoices.toLocaleString()} />
            <Stat label="Outstanding" value={moneyText(info.totals.outstanding)} tone="text-red-600" />
            <Stat label="Of which overdue" value={moneyText(info.totals.overdue)} tone="text-red-600" />
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {info.aging.map((bucket: any) => (
              <div key={bucket.bucket} className={cardClass}>
                <p className="text-xs font-medium text-slate-500">{bucket.bucket}</p>
                <p className="mt-2 text-lg font-bold text-slate-900">{moneyText(bucket.amount)}</p>
                <p className="text-xs text-slate-400">{bucket.count} invoices</p>
              </div>
            ))}
          </div>

          {info.byCustomer.length > 0 && (
            <div className={cardClass}>
              <h2 className="mb-3 text-lg font-bold text-slate-900">Who owes the most</h2>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className={headRow}>
                    <th className={th}>Customer</th>
                    <th className={`${th} text-right`}>Invoices</th>
                    <th className={`${th} text-right`}>Owes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {info.byCustomer.map((item: any) => (
                    <tr key={item.customerId}>
                      <td className="px-3 py-3 font-medium text-slate-800">{item.name}</td>
                      <td className="px-3 py-3 text-right">{item.count}</td>
                      <td className="px-3 py-3 text-right font-semibold text-red-600">{moneyText(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <div className={cardClass}>
        <h2 className="mb-3 text-lg font-bold text-slate-900">Unpaid invoices (most overdue first)</h2>

        <div className={`overflow-x-auto transition-opacity ${loading ? "opacity-50" : ""}`}>
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead>
              <tr className={headRow}>
                <th className={th}>Invoice</th>
                <th className={th}>Customer</th>
                <th className={th}>Due</th>
                <th className={`${th} text-right`}>Days overdue</th>
                <th className={`${th} text-right`}>Total</th>
                <th className={`${th} text-right`}>Paid</th>
                <th className={`${th} text-right`}>Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-3 py-3">
                    <Link href={`/dashboard/invoices/${row.id}`} className="font-semibold text-blue-700 hover:underline">
                      {row.invoiceNumber}
                    </Link>
                    <p className="text-xs text-slate-400">{row.shipment?.trackingNumber}</p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-slate-800">{row.customer?.name}</p>
                    <p className="text-xs text-slate-500">{row.customer?.phone}</p>
                  </td>
                  <td className="px-3 py-3">{row.dueDate ? formatDate(row.dueDate) : "—"}</td>
                  <td className={`px-3 py-3 text-right font-semibold ${row.daysOverdue > 0 ? "text-red-600" : "text-slate-400"}`}>
                    {row.daysOverdue}
                  </td>
                  <td className="px-3 py-3 text-right">{moneyText(row.total, row.currency)}</td>
                  <td className="px-3 py-3 text-right text-emerald-700">{moneyText(row.paid)}</td>
                  <td className="px-3 py-3 text-right font-semibold">{moneyText(row.balance)}</td>
                </tr>
              ))}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No unpaid invoices.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="print:hidden">
          <Pagination
            meta={meta}
            disabled={loading}
            onPageChange={setPage}
            onLimitChange={(value) => {
              setLimit(value);
              setPage(1);
            }}
          />
        </div>
      </div>
    </div>
  );
}

// =====================================================================
export default function ReportsPage() {
  const [tab, setTab] = useState<Tab>("shipments");
  const [range, setRange] = useState<Range>(rangeFromDays(30));

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-6 lg:p-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          eyebrow="Reports"
          title={TABS.find((item) => item.key === tab)?.label ?? "Reports"}
          subtitle={
            tab === "outstanding"
              ? "Who owes money, and for how long."
              : `${range.from} to ${range.to}. Export the filtered report as CSV, or print it / save it as PDF.`
          }
        />

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between print:hidden">
          <div className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 text-sm font-medium">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`rounded-lg px-4 py-2 transition ${
                  tab === item.key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab !== "outstanding" && <RangeFilter from={range.from} to={range.to} onChange={setRange} />}
        </div>

        {tab === "shipments" && <ShipmentsTab range={range} />}
        {tab === "exceptions" && <ExceptionsTab range={range} />}
        {tab === "revenue" && <RevenueTab range={range} />}
        {tab === "outstanding" && <OutstandingTab />}
      </div>
    </div>
  );
}
