"use client";

import api from "@/lib/axios";
import {
  Meta,
  PageHeader,
  Pagination,
  buttonClass,
  cardClass,
  emptyMeta,
  errorMessage,
  inputClass,
  secondaryButton,
  smallButton,
  unwrapList,
  unwrapMeta,
  useDebounce,
} from "@/components/shared/crud-ui";
import { SHIPMENT_BASE_PATH, formatDateTime } from "@/components/shipment/shipment.shared";
import { Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CHANNEL_OPTIONS,
  ChannelBadge,
  EVENT_OPTIONS,
  NOTIFICATION_BASE_PATH,
  NOTIFICATION_STATUS_OPTIONS,
  NotificationLog,
  NotificationStatusBadge,
  TEMPLATE_BASE_PATH,
  eventLabel,
} from "./notification.shared";

type Counts = { PENDING: number; SENT: number; FAILED: number };

export default function NotificationList() {
  const searchParams = useSearchParams();
  const [shipmentFilter, setShipmentFilter] = useState(searchParams.get("shipmentId") ?? "");

  // List (paginated)
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [counts, setCounts] = useState<Counts>({ PENDING: 0, SENT: 0, FAILED: 0 });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [eventFilter, setEventFilter] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") ?? "");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [expandedId, setExpandedId] = useState("");
  const [processingId, setProcessingId] = useState("");

  const loadLogs = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/notifications", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          event: eventFilter || undefined,
          channel: channelFilter || undefined,
          status: statusFilter || undefined,
          shipmentId: shipmentFilter || undefined,
          from: fromDate || undefined,
          to: toDate || undefined,
        },
      });

      const nextMeta = unwrapMeta(res, page, limit);
      const list = unwrapList(res);

      if (list.length === 0 && page > 1 && nextMeta.total > 0) {
        setPage(Math.max(1, Math.ceil(nextMeta.total / limit)));
        return;
      }

      setLogs(list);
      setMeta(nextMeta);
      setCounts(res?.data?.meta?.counts ?? { PENDING: 0, SENT: 0, FAILED: 0 });
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to load notifications"));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, eventFilter, channelFilter, statusFilter, shipmentFilter, fromDate, toDate]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const retry = async (log: NotificationLog) => {
    setProcessingId(log.id);

    try {
      const res = await api.patch(`/api/v1/notifications/${log.id}/retry`);

      if (res?.data?.data?.status === "SENT") toast.success("Message sent");
      else toast.error(res?.data?.data?.error || "It failed again");

      await loadLogs();
    } catch (error: any) {
      toast.error(errorMessage(error, "Failed to retry"));
    } finally {
      setProcessingId("");
    }
  };

  const cards = [
    { label: "Sent", value: counts.SENT, color: "text-emerald-600" },
    { label: "Failed", value: counts.FAILED, color: "text-red-600" },
    { label: "Pending", value: counts.PENDING, color: "text-amber-600" },
  ];

  const createHref = shipmentFilter
    ? `${NOTIFICATION_BASE_PATH}/create?shipmentId=${shipmentFilter}`
    : `${NOTIFICATION_BASE_PATH}/create`;

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          eyebrow="Notifications"
          title="Notification Log"
          subtitle="Every message sent (or tried) to customers. Failed ones can be retried once the provider works."
          actions={
            <>
              <button type="button" onClick={() => void loadLogs()} disabled={loading} className={secondaryButton}>
                <RefreshCw size={16} />
                {loading ? "Refreshing..." : "Refresh"}
              </button>

              <Link href={TEMPLATE_BASE_PATH} className={secondaryButton}>
                Templates
              </Link>

              <Link href={createHref} className={buttonClass}>
                <Plus size={16} />
                Send Notification
              </Link>
            </>
          }
        />

        <div className="grid grid-cols-3 gap-3">
          {cards.map((card) => (
            <div key={card.label} className={cardClass}>
              <p className="text-xs font-medium text-slate-500 sm:text-sm">{card.label}</p>
              <p className={`mt-2 text-2xl font-bold ${card.color}`}>{card.value.toLocaleString()}</p>
              <p className="mt-1 text-xs text-slate-400">matching the filters</p>
            </div>
          ))}
        </div>

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">All Notifications</h2>
              <p className="mt-1 text-sm text-slate-500">
                {meta.total.toLocaleString()} records
                {shipmentFilter && (
                  <>
                    {" "}
                    · one shipment only ·{" "}
                    <button
                      type="button"
                      className="font-medium text-blue-600 hover:underline"
                      onClick={() => {
                        setShipmentFilter("");
                        setPage(1);
                      }}
                    >
                      Show all
                    </button>
                  </>
                )}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input
                className={`${inputClass} mt-0`}
                placeholder="Search recipient, message, tracking number..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />

              <select
                className={`${inputClass} mt-0`}
                value={eventFilter}
                onChange={(e) => {
                  setEventFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All events</option>
                {EVENT_OPTIONS.map((event) => (
                  <option key={event} value={event}>
                    {eventLabel(event)}
                  </option>
                ))}
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={channelFilter}
                onChange={(e) => {
                  setChannelFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All channels</option>
                {CHANNEL_OPTIONS.map((channel) => (
                  <option key={channel} value={channel}>
                    {channel}
                  </option>
                ))}
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All statuses</option>
                {NOTIFICATION_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <input
                className={`${inputClass} mt-0`}
                type="date"
                value={fromDate}
                title="From"
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
              />

              <input
                className={`${inputClass} mt-0`}
                type="date"
                value={toDate}
                title="To"
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className={`overflow-x-auto transition-opacity ${loading ? "opacity-50" : ""}`}>
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                  <th className="px-3 py-3">Time</th>
                  <th className="px-3 py-3">Shipment</th>
                  <th className="px-3 py-3">Event</th>
                  <th className="px-3 py-3">Channel</th>
                  <th className="px-3 py-3">Recipient</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <Fragment key={log.id}>
                    <tr className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-3 py-4">
                        <button
                          type="button"
                          className="text-left text-slate-700 hover:underline"
                          onClick={() => setExpandedId((prev) => (prev === log.id ? "" : log.id))}
                        >
                          {formatDateTime(log.createdAt)}
                        </button>
                      </td>
                      <td className="px-3 py-4">
                        {log.shipment ? (
                          <Link
                            href={`${SHIPMENT_BASE_PATH}/${log.shipment.id}`}
                            className="font-semibold text-blue-700 hover:underline"
                          >
                            {log.shipment.trackingNumber}
                          </Link>
                        ) : (
                          <span className="text-slate-400">Test message</span>
                        )}
                      </td>
                      <td className="px-3 py-4 text-slate-700">{eventLabel(log.event)}</td>
                      <td className="px-3 py-4">
                        <ChannelBadge value={log.channel} />
                      </td>
                      <td className="px-3 py-4">
                        <p className="text-slate-800">{log.recipient}</p>
                        <p className="text-xs text-slate-400">{log.customer?.name || ""}</p>
                      </td>
                      <td className="px-3 py-4">
                        <NotificationStatusBadge value={log.status} />
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex justify-end">
                          {log.status === "FAILED" && (
                            <button
                              type="button"
                              disabled={processingId === log.id}
                              onClick={() => void retry(log)}
                              className={`${smallButton} bg-amber-50 text-amber-700 hover:bg-amber-100`}
                            >
                              {processingId === log.id ? "Retrying..." : "Retry"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>

                    {expandedId === log.id && (
                      <tr className="bg-slate-50">
                        <td colSpan={7} className="px-4 py-4">
                          <div className="space-y-2 text-sm text-slate-600">
                            {log.subject && (
                              <p>
                                Subject: <strong>{log.subject}</strong>
                              </p>
                            )}
                            <p className="whitespace-pre-wrap rounded-lg bg-white p-3 text-slate-700">{log.body}</p>
                            {log.error && <p className="text-red-600">Error: {log.error}</p>}
                            <p className="text-xs text-slate-400">
                              {log.sentAt ? `Sent ${formatDateTime(log.sentAt)}` : "Not sent"}
                              {log.providerRef ? ` · provider reference ${log.providerRef}` : ""}
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}

                {!loading && logs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      No notifications found.
                    </td>
                  </tr>
                )}

                {loading && logs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      Loading notifications...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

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
