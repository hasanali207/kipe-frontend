"use client";

import api from "@/lib/axios";
import {
  PageHeader,
  cardClass,
  errorMessage,
  inputClass,
  secondaryButton,
  useDebounce,
} from "@/components/shared/crud-ui";
import {
  SHIPMENT_BASE_PATH,
  ShipmentStatusBadge,
  formatDateTime,
  moneyText,
} from "@/components/shipment/shipment.shared";
import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  HBarList,
  RangeFilter,
  TrendChart,
  rangeFromDays,
} from "./report.shared";

type Dashboard = {
  range: { from: string; to: string };
  shipments: {
    inRange: number;
    open: number;
    overdue: number;
    bookedToday: number;
    deliveredToday: number;
    byStatus: Record<string, number>;
  };
  deliveries: {
    assigned: number;
    outForDelivery: number;
    failed: number;
    delivered: number;
  };
  billing: {
    billed: number;
    collected: number;
    outstanding: number;
    unpaidInvoices: number;
    overdueInvoices: number;
    overdueAmount: number;
  };
  tasks: Record<string, number>;
  trend: { date: string; booked: number; delivered: number }[];
  recentActivity: {
    id: string;
    status: string;
    eventTime: string;
    location?: string | null;
    isPublic: boolean;
    shipment: { id: string; trackingNumber: string };
    createdBy?: { name: string } | null;
  }[];
};

type SearchResult = {
  shipments: {
    id: string;
    trackingNumber: string;
    status: string;
    originCity: string;
    destinationCity: string;
    sender: { name: string };
    receiver: { name: string };
  }[];
  customers: {
    id: string;
    customerNumber: string;
    name: string;
    phone: string;
    city?: string | null;
  }[];
};

// where each task opens
const TASKS: { key: string; label: string; href: string; tone: string }[] = [
  {
    key: "overdueShipments",
    label: "Overdue shipments",
    href: "/dashboard/shipments?overdue=true",
    tone: "text-red-600",
  },
  {
    key: "failedDeliveries",
    label: "Failed deliveries to retry",
    href: "/dashboard/deliveries?status=FAILED",
    tone: "text-red-600",
  },
  {
    key: "overdueInvoices",
    label: "Overdue invoices",
    href: "/dashboard/invoices?overdue=true",
    tone: "text-red-600",
  },
  {
    key: "transfersOnTheWay",
    label: "Transfers on the way",
    href: "/dashboard/transfers?status=DISPATCHED",
    tone: "text-amber-600",
  },
  {
    key: "awaitingConfirmation",
    label: "Bookings waiting for confirmation",
    href: "/dashboard/shipments?recordStatus=BOOKED",
    tone: "text-amber-600",
  },
  {
    key: "draftShipments",
    label: "Draft shipments",
    href: "/dashboard/shipments?recordStatus=DRAFT",
    tone: "text-slate-700",
  },
  {
    key: "draftInvoices",
    label: "Draft invoices",
    href: "/dashboard/invoices?status=DRAFT",
    tone: "text-slate-700",
  },
  {
    key: "failedNotifications",
    label: "Failed notifications (7 days)",
    href: "/dashboard/notifications?status=FAILED",
    tone: "text-amber-600",
  },
];

export default function DashboardPage() {
  const [range, setRange] = useState(rangeFromDays(30));
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);

  // quick search
  const [term, setTerm] = useState("");
  const debounced = useDebounce(term, 350);
  const [results, setResults] = useState<SearchResult | null>(null);
  const [searching, setSearching] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/reports/dashboard", { params: range });
      setData(res?.data?.data as Dashboard);
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to load the dashboard"));
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (debounced.trim().length < 2) {
      setResults(null);
      return;
    }

    let cancelled = false;
    setSearching(true);

    api
      .get("/api/v1/reports/quick-search", { params: { q: debounced.trim() } })
      .then((res) => {
        if (!cancelled) setResults(res?.data?.data as SearchResult);
      })
      .catch(() => {
        if (!cancelled) setResults(null);
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debounced]);

  const kpis = data
    ? [
        {
          label: "Shipments (range)",
          value: data.shipments.inRange.toLocaleString(),
          tone: "text-slate-900",
        },
        {
          label: "Open shipments",
          value: data.shipments.open.toLocaleString(),
          tone: "text-blue-600",
        },
        {
          label: "Overdue",
          value: data.shipments.overdue.toLocaleString(),
          tone: "text-red-600",
        },
        {
          label: "Today",
          value: `${data.shipments.bookedToday} booked · ${data.shipments.deliveredToday} delivered`,
          tone: "text-slate-900",
          small: true,
        },
        {
          label: "Billed (range)",
          value: moneyText(data.billing.billed),
          tone: "text-slate-900",
          small: true,
        },
        {
          label: "Collected (range)",
          value: moneyText(data.billing.collected),
          tone: "text-emerald-600",
          small: true,
        },
        {
          label: "Outstanding now",
          value: moneyText(data.billing.outstanding),
          tone: "text-red-600",
          small: true,
        },
        {
          label: "Deliveries",
          value: `${data.deliveries.outForDelivery} out · ${data.deliveries.assigned} assigned`,
          tone: "text-slate-900",
          small: true,
        },
      ]
    : [];

  const activeTasks = data
    ? TASKS.filter((task) => (data.tasks[task.key] ?? 0) > 0)
    : [];

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          eyebrow="Overview"
          title="Dashboard"
          subtitle="What is happening in cargo, deliveries and billing, and what needs attention."
          actions={
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className={secondaryButton}
            >
              <RefreshCw size={16} />
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          }
        />

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          {/* Quick search */}
          <div className="relative w-full lg:max-w-md">
            <input
              className={`${inputClass} mt-0`}
              placeholder="Search tracking no., customer, phone, city or date (2026-12-31)..."
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />

            {debounced.trim().length >= 2 && (
              <div className="absolute z-20 mt-1 max-h-96 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                {searching && (
                  <p className="px-3 py-2 text-xs text-slate-500">
                    Searching...
                  </p>
                )}

                {!searching &&
                  results &&
                  results.shipments.length === 0 &&
                  results.customers.length === 0 && (
                    <p className="px-3 py-2 text-xs text-slate-500">
                      Nothing found.
                    </p>
                  )}

                {results && results.shipments.length > 0 && (
                  <>
                    <p className="bg-slate-50 px-3 py-1.5 text-[11px] font-semibold uppercase text-slate-400">
                      Shipments
                    </p>
                    {results.shipments.map((shipment) => (
                      <Link
                        key={shipment.id}
                        href={`${SHIPMENT_BASE_PATH}/${shipment.id}`}
                        className="block px-3 py-2 hover:bg-slate-50"
                        onClick={() => setTerm("")}
                      >
                        <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                          {shipment.trackingNumber}
                          <ShipmentStatusBadge value={shipment.status} />
                        </p>
                        <p className="text-xs text-slate-500">
                          {shipment.sender.name} → {shipment.receiver.name} ·{" "}
                          {shipment.originCity} → {shipment.destinationCity}
                        </p>
                      </Link>
                    ))}
                  </>
                )}

                {results && results.customers.length > 0 && (
                  <>
                    <p className="bg-slate-50 px-3 py-1.5 text-[11px] font-semibold uppercase text-slate-400">
                      Customers
                    </p>
                    {results.customers.map((customer) => (
                      <Link
                        key={customer.id}
                        href={`/dashboard/customers/${customer.id}/edit`}
                        className="block px-3 py-2 hover:bg-slate-50"
                        onClick={() => setTerm("")}
                      >
                        <p className="text-sm font-semibold text-slate-800">
                          {customer.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {customer.customerNumber} · {customer.phone}
                          {customer.city ? ` · ${customer.city}` : ""}
                        </p>
                      </Link>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          <RangeFilter from={range.from} to={range.to} onChange={setRange} />
        </div>

        {loading && !data && (
          <div className={`${cardClass} text-sm text-slate-500`}>
            Loading the dashboard...
          </div>
        )}

        {data && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {kpis.map((kpi) => (
                <div key={kpi.label} className={cardClass}>
                  <p className="text-xs font-medium text-slate-500 sm:text-sm">
                    {kpi.label}
                  </p>
                  <p
                    className={`mt-2 font-bold ${kpi.tone} ${kpi.small ? "text-base sm:text-lg" : "text-2xl"}`}
                  >
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className={`${cardClass} lg:col-span-2`}>
                <h2 className="mb-4 text-lg font-bold text-slate-900">
                  Shipments per day
                </h2>
                <TrendChart data={data.trend} />
              </div>

              <div className={cardClass}>
                <h2 className="mb-4 text-lg font-bold text-slate-900">
                  By status
                </h2>
                <HBarList
                  rows={Object.entries(data.shipments.byStatus)
                    .filter(([, value]) => value > 0)
                    .sort((a, b) => b[1] - a[1])
                    .map(([status, value]) => ({
                      label: status.replaceAll("_", " "),
                      value,
                    }))}
                />
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className={cardClass}>
                <h2 className="mb-4 text-lg font-bold text-slate-900">
                  Needs attention
                </h2>

                {activeTasks.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Nothing is waiting. Well done.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {activeTasks.map((task) => (
                      <li key={task.key}>
                        <Link
                          href={task.href}
                          className="flex items-center justify-between py-3 hover:bg-slate-50"
                        >
                          <span className="text-sm text-slate-700">
                            {task.label}
                          </span>
                          <strong className={`text-lg ${task.tone}`}>
                            {data.tasks[task.key].toLocaleString()}
                          </strong>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}

                {data.billing.overdueInvoices > 0 && (
                  <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                    {data.billing.overdueInvoices} invoices are overdue:{" "}
                    {moneyText(data.billing.overdueAmount)} to collect.
                  </p>
                )}
              </div>

              <div className={cardClass}>
                <h2 className="mb-4 text-lg font-bold text-slate-900">
                  Recent activity
                </h2>

                {data.recentActivity.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No tracking events yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {data.recentActivity.map((event) => (
                      <li
                        key={event.id}
                        className="flex items-start justify-between gap-3 text-sm"
                      >
                        <div>
                          <Link
                            href={`${SHIPMENT_BASE_PATH}/${event.shipment.id}`}
                            className="font-semibold text-blue-700 hover:underline"
                          >
                            {event.shipment.trackingNumber}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {event.status.replaceAll("_", " ")}
                            {event.location ? ` · ${event.location}` : ""}
                            {event.createdBy
                              ? ` · ${event.createdBy.name}`
                              : ""}
                          </p>
                        </div>
                        <span className="whitespace-nowrap text-xs text-slate-400">
                          {formatDateTime(event.eventTime)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
