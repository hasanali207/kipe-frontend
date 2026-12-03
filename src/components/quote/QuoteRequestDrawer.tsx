"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import {
  Field,
  buttonClass,
  errorMessage,
  inputClass,
  secondaryButton,
} from "@/components/shared/crud-ui";
import api from "@/lib/axios";
import { telLink, whatsappLink } from "@/lib/website";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Mail,
  MessageCircle,
  Package,
  Phone,
  Save,
  UserPlus,
  Weight,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  QUOTE_API,
  QUOTE_STATUSES,
  QuoteStatusBadge,
  SERVICE_LABEL,
  STATUS_LABEL,
  STATUS_STYLE,
  dateTimeText,
  moneyText,
  numberText,
  type QuoteRequest,
  type QuoteStatus,
} from "./quote.shared";

type StaffOption = { id: string; name: string; role: string };

// Right-side panel: everything about one request + follow-up actions
export default function QuoteRequestDrawer({
  id,
  currentUser,
  isManager,
  onClose,
  onChanged,
}: {
  id: string;
  currentUser: { id?: string; role?: string } | null;
  isManager: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t } = useLang();

  const [item, setItem] = useState<QuoteRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [converting, setConverting] = useState(false);
  const [staff, setStaff] = useState<StaffOption[]>([]);

  const [form, setForm] = useState({
    quotedAmount: "",
    currency: "XAF",
    internalNotes: "",
    lostReason: "",
    assignedToId: "",
  });

  const canConvert = ["OWNER", "ADMIN", "BRANCH_STAFF"].includes(
    currentUser?.role ?? "",
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`${QUOTE_API}/${id}`);
      const data: QuoteRequest = res?.data?.data;
      setItem(data);
      setForm({
        quotedAmount:
          data.quotedAmount !== null && data.quotedAmount !== undefined
            ? String(Number(data.quotedAmount))
            : "",
        currency: data.currency || "XAF",
        internalNotes: data.internalNotes || "",
        lostReason: data.lostReason || "",
        assignedToId: data.assignedToId || "",
      });
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t("Failed to load the request", "Échec du chargement de la demande"),
        ),
      );
      onClose();
    } finally {
      setLoading(false);
    }
  }, [id, onClose, t]);

  useEffect(() => {
    void load();
  }, [load]);

  // staff list for "assign to" (owner / admin may list users)
  useEffect(() => {
    if (!isManager) return;

    api
      .get("/api/v1/user", {
        params: { isActive: "true", limit: 100, page: 1 },
      })
      .then((res) => {
        const list = (res?.data?.data ?? []) as StaffOption[];
        setStaff(
          list.filter(
            (person) =>
              person.role !== "CUSTOMER" && person.role !== "DELIVERY_STAFF",
          ),
        );
      })
      .catch(() => setStaff([]));
  }, [isManager]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const patch = async (body: Record<string, unknown>, success: string) => {
    if (!item) return;
    setSaving(true);

    try {
      const res = await api.patch(`${QUOTE_API}/${item.id}`, body);
      const updated: QuoteRequest = res?.data?.data;
      setItem((prev) => (prev ? { ...prev, ...updated } : updated));
      toast.success(success);
      onChanged();
    } catch (error) {
      toast.error(
        errorMessage(error, t("Save failed", "Échec de l'enregistrement")),
      );
    } finally {
      setSaving(false);
    }
  };

  const setStatus = (status: QuoteStatus) => {
    if (status === "LOST" && !form.lostReason.trim()) {
      toast.error(
        t(
          "Write why it was lost first (below).",
          "Indiquez d'abord pourquoi elle est perdue (ci-dessous).",
        ),
      );
      document.getElementById("quote-lost-reason")?.focus();
      return;
    }

    void patch(
      {
        status,
        ...(status === "LOST" && { lostReason: form.lostReason.trim() }),
      },
      t(
        `Status: ${STATUS_LABEL[status][0]}`,
        `Statut : ${STATUS_LABEL[status][1]}`,
      ),
    );
  };

  const saveFollowUp = () =>
    patch(
      {
        quotedAmount: form.quotedAmount === "" ? null : form.quotedAmount,
        currency: form.currency || null,
        internalNotes: form.internalNotes,
        lostReason: form.lostReason,
        ...(isManager && { assignedToId: form.assignedToId || null }),
        // a price was written on a new / contacted request: it is now "quote sent"
        ...(form.quotedAmount &&
          item &&
          ["NEW", "CONTACTED"].includes(item.status) && { status: "QUOTED" }),
      },
      t("Follow-up saved", "Suivi enregistré"),
    );

  const convert = async (customerId?: string) => {
    if (!item) return;
    setConverting(true);

    try {
      const res = await api.post(
        `${QUOTE_API}/${item.id}/convert`,
        customerId ? { customerId } : {},
      );
      const result = res?.data?.data;
      toast.success(
        result?.created
          ? t(
              `Customer ${result.customer.customerNumber} created`,
              `Client ${result.customer.customerNumber} créé`,
            )
          : t("Linked to the customer", "Lié au client"),
      );
      await load();
      onChanged();
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t("Could not create the customer", "Impossible de créer le client"),
        ),
      );
    } finally {
      setConverting(false);
    }
  };

  const info = (
    icon: React.ReactNode,
    label: string,
    value: React.ReactNode,
  ) => (
    <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
      <span className="mt-0.5 text-slate-400">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </span>
        <span className="block break-words text-sm font-semibold text-slate-700">
          {value || "—"}
        </span>
      </span>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-end"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 bg-[#0f2a4a]/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        {/* header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#142D5B] via-[#1D4380] to-[#2563A6] px-6 py-5 text-white">
          <div className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full border-[26px] border-white/5" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-100">
                {t("Quote request", "Demande de cotation")}
              </p>
              <h2 className="mt-1 text-xl font-bold">
                {item?.quoteNumber ?? "…"}
              </h2>
              {item && (
                <p className="mt-1 text-xs text-blue-100/80">
                  {t("Received", "Reçue le")} {dateTimeText(item.createdAt)}
                  {item.locale ? ` · ${item.locale}` : ""}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("Close", "Fermer")}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 transition hover:bg-white/20"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {loading || !item ? (
          <div className="flex flex-1 items-center justify-center gap-3 text-sm text-slate-500">
            <Loader2 size={20} className="animate-spin text-[#e5007d]" />
            {t("Loading...", "Chargement...")}
          </div>
        ) : (
          <div className="flex-1 space-y-6 overflow-y-auto p-6">
            {/* client + quick contact */}
            <section>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-[#0a1a44]">
                    {item.name}
                  </h3>
                  {item.companyName && (
                    <p className="flex items-center gap-1.5 text-sm text-slate-500">
                      <Building2 size={14} />
                      {item.companyName}
                    </p>
                  )}
                </div>
                <QuoteStatusBadge status={item.status} />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <a
                  href={telLink(item.phone)}
                  className={`${secondaryButton} h-11`}
                >
                  <Phone size={15} />
                  {t("Call", "Appeler")}
                </a>
                <a
                  href={whatsappLink(
                    item.phone,
                    `${t("Hello", "Bonjour")} ${item.name}, ${t("about your quote request", "concernant votre demande de cotation")} ${item.quoteNumber}`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${secondaryButton} h-11 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700`}
                >
                  <MessageCircle size={15} />
                  WhatsApp
                </a>
                {item.email ? (
                  <a
                    href={`mailto:${item.email}?subject=${encodeURIComponent(`${t("Your quote", "Votre cotation")} ${item.quoteNumber}`)}`}
                    className={`${secondaryButton} h-11`}
                  >
                    <Mail size={15} />
                    Email
                  </a>
                ) : (
                  <span
                    className={`${secondaryButton} h-11 cursor-not-allowed opacity-50`}
                  >
                    <Mail size={15} />
                    Email
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {item.phone}
                {item.email ? ` · ${item.email}` : ""}
              </p>
            </section>

            {/* shipment */}
            <section>
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                {t("What to ship", "À expédier")}
              </h4>

              <div className="mb-3 flex items-center gap-3 rounded-2xl border border-pink-100 bg-pink-50/60 p-4">
                <span className="text-sm font-bold text-[#0a1a44]">
                  {item.origin || "—"}
                </span>
                <ArrowRight size={16} className="text-[#e5007d]" />
                <span className="text-sm font-bold text-[#0a1a44]">
                  {item.destination || "—"}
                </span>
                <span className="ml-auto rounded-full bg-white px-3 py-1 text-xs font-bold text-[#e5007d]">
                  {t(...SERVICE_LABEL[item.service])}
                </span>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {info(
                  <Weight size={15} />,
                  t("Weight", "Poids"),
                  item.weightKg ? `${numberText(item.weightKg)} kg` : null,
                )}
                {info(
                  <Package size={15} />,
                  t("Volume / packages", "Volume / colis"),
                  [
                    item.volumeM3 ? `${numberText(item.volumeM3, 3)} m³` : null,
                    item.packageCount
                      ? `${item.packageCount} ${t("pcs", "colis")}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · "),
                )}
                {info(
                  <Package size={15} />,
                  t("Goods", "Marchandises"),
                  item.goodsDescription,
                )}
                {info(
                  <CalendarDays size={15} />,
                  t("Wanted date", "Date souhaitée"),
                  item.preferredDate
                    ? dateTimeText(item.preferredDate)
                        .split(" ")
                        .slice(0, 3)
                        .join(" ")
                    : null,
                )}
              </div>

              {item.details && (
                <p className="mt-3 whitespace-pre-line rounded-xl border border-slate-100 bg-white p-4 text-sm leading-6 text-slate-600">
                  {item.details}
                </p>
              )}
            </section>

            {/* status */}
            <section>
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                {t("Status", "Statut")}
              </h4>
              <div className="grid grid-cols-3 gap-2">
                {QUOTE_STATUSES.map((status) => {
                  const active = item.status === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      disabled={saving || active}
                      onClick={() => setStatus(status)}
                      className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition disabled:cursor-default ${
                        active
                          ? `${STATUS_STYLE[status].badge} ring-2 ring-offset-1 ring-pink-200`
                          : "border-slate-200 bg-white text-slate-600 hover:border-pink-200 hover:bg-pink-50"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${STATUS_STYLE[status].dot}`}
                      />
                      {t(...STATUS_LABEL[status])}
                    </button>
                  );
                })}
              </div>
              {(item.contactedAt || item.closedAt) && (
                <p className="mt-2 text-xs text-slate-400">
                  {item.contactedAt &&
                    `${t("Contacted", "Contacté")} ${dateTimeText(item.contactedAt)}`}
                  {item.closedAt &&
                    ` · ${t("Closed", "Clôturé")} ${dateTimeText(item.closedAt)}`}
                </p>
              )}
            </section>

            {/* follow-up */}
            <section className="rounded-2xl border border-slate-200 p-4">
              <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-400">
                {t("Follow-up", "Suivi")}
              </h4>

              <div className="grid gap-4 sm:grid-cols-[1fr_110px]">
                <Field label={t("Price quoted", "Prix proposé")}>
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={form.quotedAmount}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        quotedAmount: e.target.value,
                      }))
                    }
                    placeholder="0"
                  />
                </Field>
                <Field label={t("Currency", "Devise")}>
                  <input
                    className={`${inputClass} uppercase`}
                    maxLength={3}
                    value={form.currency}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        currency: e.target.value.toUpperCase(),
                      }))
                    }
                  />
                </Field>
              </div>

              {isManager && (
                <div className="mt-4">
                  <Field label={t("Handled by", "Responsable")}>
                    <select
                      className={inputClass}
                      value={form.assignedToId}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          assignedToId: e.target.value,
                        }))
                      }
                    >
                      <option value="">{t("Nobody", "Personne")}</option>
                      {staff.map((person) => (
                        <option key={person.id} value={person.id}>
                          {person.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              )}

              {!isManager && item.assignedToId !== currentUser?.id && (
                <button
                  type="button"
                  disabled={saving || !currentUser?.id}
                  onClick={() =>
                    void patch(
                      { assignedToId: currentUser?.id },
                      t("Assigned to you", "Attribuée à vous"),
                    )
                  }
                  className={`${secondaryButton} mt-4 w-full`}
                >
                  <UserPlus size={15} />
                  {t("Take this request", "Prendre cette demande")}
                </button>
              )}

              <div className="mt-4">
                <Field
                  label={t("Internal notes", "Notes internes")}
                  hint={t(
                    "Never shown to the client.",
                    "Jamais montrées au client.",
                  )}
                >
                  <textarea
                    className={`${inputClass} min-h-24 resize-y`}
                    value={form.internalNotes}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        internalNotes: e.target.value,
                      }))
                    }
                    maxLength={5000}
                  />
                </Field>
              </div>

              <div className="mt-4">
                <Field label={t("Why lost (when lost)", "Raison de la perte")}>
                  <input
                    id="quote-lost-reason"
                    className={inputClass}
                    value={form.lostReason}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        lostReason: e.target.value,
                      }))
                    }
                    placeholder={t(
                      "Price, delay, no answer...",
                      "Prix, délai, pas de réponse...",
                    )}
                    maxLength={500}
                  />
                </Field>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => void saveFollowUp()}
                className={`${buttonClass} mt-5 w-full`}
              >
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                {t("Save follow-up", "Enregistrer le suivi")}
              </button>

              {item.quotedAmount !== null &&
                item.quotedAmount !== undefined && (
                  <p className="mt-3 text-center text-xs text-slate-500">
                    {t("Saved price:", "Prix enregistré :")}{" "}
                    <strong className="text-slate-700">
                      {moneyText(item.quotedAmount, item.currency)}
                    </strong>
                  </p>
                )}
            </section>

            {/* customer */}
            <section className="rounded-2xl border border-slate-200 p-4">
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                {t("Customer", "Client")}
              </h4>

              {item.customer ? (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 p-3">
                  <span className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 size={17} />
                    {item.customer.customerNumber} · {item.customer.name}
                  </span>
                  <span className="flex shrink-0 gap-3">
                    <Link
                      href={`/dashboard/customers/${item.customer.id}/edit`}
                      className="text-xs font-bold text-emerald-700 hover:underline"
                    >
                      {t("Open", "Ouvrir")}
                    </Link>
                    <Link
                      href="/dashboard/shipments/create"
                      className="text-xs font-bold text-emerald-700 hover:underline"
                    >
                      {t("Book a shipment", "Réserver")}
                    </Link>
                  </span>
                </div>
              ) : (
                <>
                  {(item.matchingCustomers?.length ?? 0) > 0 && (
                    <div className="mb-3 space-y-2">
                      <p className="text-xs text-slate-500">
                        {t(
                          "Maybe already a customer:",
                          "Peut-être déjà client :",
                        )}
                      </p>
                      {item.matchingCustomers!.map((customer) => (
                        <div
                          key={customer.id}
                          className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"
                        >
                          <span className="min-w-0 text-sm">
                            <span className="block font-semibold text-slate-700">
                              {customer.customerNumber} · {customer.name}
                            </span>
                            <span className="block truncate text-xs text-slate-500">
                              {[customer.phone, customer.email, customer.city]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </span>
                          {canConvert && (
                            <button
                              type="button"
                              disabled={converting}
                              onClick={() => void convert(customer.id)}
                              className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#e5007d] ring-1 ring-pink-200 transition hover:bg-pink-50"
                            >
                              {t("Link", "Lier")}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {canConvert ? (
                    <button
                      type="button"
                      disabled={converting}
                      onClick={() => void convert()}
                      className={`${secondaryButton} w-full`}
                    >
                      {converting ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <UserPlus size={15} />
                      )}
                      {t(
                        "Create a customer from this request",
                        "Créer un client à partir de cette demande",
                      )}
                    </button>
                  ) : (
                    <p className="text-xs text-slate-400">
                      {t("Not a customer yet.", "Pas encore client.")}
                    </p>
                  )}
                </>
              )}
            </section>

            {item.source && (
              <p className="text-center text-[11px] text-slate-400">
                {t("Sent from", "Envoyée depuis")} {item.source}
              </p>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
