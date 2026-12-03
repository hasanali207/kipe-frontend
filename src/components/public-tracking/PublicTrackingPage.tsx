"use client";

import { formatDate } from "@/components/shared/crud-ui";
import { formatDateTime } from "@/components/shipment/shipment.shared";
import api from "@/lib/axios";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Boxes,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Check,
  Clock,
  Copy,
  Globe,
  Hash,
  History,
  Mail,
  MapPin,
  Navigation,
  PackageSearch,
  Phone,
  Plane,
  RefreshCw,
  Search,
  Ship,
  StickyNote,
  Truck,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useLang } from "../Homepages/LanguageProvider";

// Public page (no login): /track  or  /track?number=AIL-000001K7Q
// The link in the notification messages (TRACKING_PAGE_URL) points here.

type Branding = {
  companyName: string;
  logoUrl?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  trackingTitle?: string | null;
  trackingSubtitle?: string | null;
  trackingPrimaryColor?: string | null;
  trackingFooterText?: string | null;
};

type Tracking = {
  trackingNumber: string;
  searchedBy: "TRACKING_NUMBER" | "PACKAGE";
  status: {
    code: string;
    label: string;
    color: string | null;
    isException: boolean;
  };
  service: string;
  cargoMode: string;
  origin: { city: string; country?: string | null };
  destination: { city: string; country?: string | null };
  bookingDate: string;
  expectedDeliveryDate?: string | null;
  deliveredAt?: string | null;
  packageCount: number;
  lastUpdated: string;
  steps: {
    status: string;
    label: string;
    reached: boolean;
    current: boolean;
  }[];
  events: {
    status: string;
    label: string;
    color: string | null;
    location?: string | null;
    note?: string | null;
    time: string;
  }[];
};

const DEFAULT_COLOR = "#e5007d";

const cardClass =
  "rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.06)]";

// Icon for the cargo mode (AIR / SEA / anything else = road)
function ModeIcon({ mode, size = 18 }: { mode: string; size?: number }) {
  const value = mode.toUpperCase();

  if (value.includes("AIR")) return <Plane size={size} />;
  if (value.includes("SEA") || value.includes("OCEAN"))
    return <Ship size={size} />;

  return <Truck size={size} />;
}

function InfoTile({
  icon,
  label,
  value,
  brand,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  brand: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${brand}14`, color: brand }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p className="break-words text-sm font-semibold text-slate-800">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function PublicTrackingPage({
  embedded = false,
}: {
  /** inside the website layout (menu + footer already shown) */
  embedded?: boolean;
}) {
  const { t } = useLang();

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const numberParam = searchParams.get("number") ?? "";

  const [branding, setBranding] = useState<Branding | null>(null);
  const [input, setInput] = useState(numberParam);
  const [result, setResult] = useState<Tracking | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const brand = /^#[0-9A-Fa-f]{6}$/.test(branding?.trackingPrimaryColor ?? "")
    ? (branding?.trackingPrimaryColor as string)
    : DEFAULT_COLOR;

  // branding (logo, title, color, footer)
  useEffect(() => {
    api
      .get("/api/v1/tracking/config")
      .then((res) => setBranding(res?.data?.data?.company ?? null))
      .catch(() => setBranding(null));
  }, []);

  const track = useCallback(
    async (raw: string) => {
      const value = raw.trim();

      if (!value) return;

      setLoading(true);
      setError("");
      setResult(null);

      try {
        const res = await api.get(
          `/api/v1/tracking/${encodeURIComponent(value)}`,
        );
        setResult(res?.data?.data as Tracking);
      } catch (err: any) {
        const status = err?.response?.status;

        if (status === 429) {
          const wait = Number(err?.response?.headers?.["retry-after"]);

          setError(
            t(
              `Too many searches. Please wait ${Number.isFinite(wait) && wait > 0 ? `${wait} seconds` : "a moment"} and try again.`,
              `Trop de recherches. Veuillez patienter ${Number.isFinite(wait) && wait > 0 ? `${wait} secondes` : "un instant"} et réessayer.`,
            ),
          );
        } else if (status === 404) {
          setError(
            t(
              "No shipment was found with this number. Please check it and try again.",
              "Aucune expédition trouvée avec ce numéro. Vérifiez-le et réessayez.",
            ),
          );
        } else if (status === 400) {
          setError(
            t(
              "Please enter a valid tracking number (letters, numbers and dashes).",
              "Veuillez saisir un numéro de suivi valide (lettres, chiffres et tirets).",
            ),
          );
        } else {
          setError(
            t(
              "Something went wrong. Please try again later.",
              "Une erreur s'est produite. Veuillez réessayer plus tard.",
            ),
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [t],
  );

  // opened from a link / message: ?number=...
  useEffect(() => {
    if (numberParam) {
      setInput(numberParam);
      void track(numberParam);
    }
  }, [numberParam, track]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const value = input.trim();

    if (!value) return;

    // keep the number in the address so the result can be shared / refreshed
    if (value.toUpperCase() === numberParam.toUpperCase()) {
      void track(value);
    } else {
      router.replace(`${pathname}?number=${encodeURIComponent(value)}`);
    }
  };

  const copyNumber = async () => {
    if (!result) return;

    try {
      await navigator.clipboard.writeText(result.trackingNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard not available: nothing to do
    }
  };

  const contacts = [
    {
      icon: <Phone size={13} />,
      value: branding?.phone,
      href: `tel:${branding?.phone}`,
    },
    {
      icon: <Mail size={13} />,
      value: branding?.email,
      href: `mailto:${branding?.email}`,
    },
    {
      icon: <Globe size={13} />,
      value: branding?.website,
      href: /^https?:\/\//i.test(branding?.website ?? "")
        ? (branding?.website as string)
        : `https://${branding?.website}`,
    },
  ].filter((item) => item.value);

  return (
    <div className="min-h-screen bg-[#F4F7FC]">
      {/* Hero */}
      <header
        className="relative overflow-hidden text-white"
        style={{ backgroundColor: brand }}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0a1a44]/70 via-[#e5007d]/30 to-transparent" />
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[40px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-white/10 blur-3xl" />

        <div
          className={`relative mx-auto max-w-3xl px-4 pb-24 ${embedded ? "pt-12" : "pt-5"}`}
        >
          <div
            className={`flex items-center gap-3 ${embedded ? "hidden" : ""}`}
          >
            {branding?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={branding.logoUrl}
                alt=""
                className="h-10 w-auto rounded-xl bg-white/95 p-1 shadow-sm"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10">
                <PackageSearch size={20} />
              </div>
            )}
            <p className="text-lg font-bold tracking-tight">
              {branding?.companyName ??
                t("Shipment Tracking", "Suivi d'expédition")}
            </p>
          </div>

          <div className="mt-9 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md">
              <PackageSearch size={28} />
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {branding?.trackingTitle ||
                t("Track your shipment", "Suivez votre expédition")}
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-white/80">
              {branding?.trackingSubtitle ||
                t(
                  "Enter your tracking number to see the latest status.",
                  "Saisissez votre numéro de suivi pour voir le dernier statut.",
                )}
            </p>
          </div>
        </div>
      </header>

      <main className="relative mx-auto -mt-14 max-w-3xl space-y-6 px-4 pb-10">
        {/* Search */}
        <section className={`${cardClass} p-4 sm:p-5`}>
          <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Hash
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3.5 pl-11 pr-4 text-base font-semibold uppercase tracking-wide text-slate-900 outline-none transition placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                placeholder={t("e.g. AIL-000001K7Q", "ex. AIL-000001K7Q")}
                aria-label={t("Tracking number", "Numéro de suivi")}
                value={input}
                maxLength={40}
                autoFocus
                onChange={(e) => setInput(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading || input.trim().length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                backgroundColor: brand,
                boxShadow: `0 10px 20px -8px ${brand}80`,
              }}
            >
              {loading ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Search size={16} />
              )}
              {loading
                ? t("Searching...", "Recherche...")
                : t("Track", "Suivre")}
            </button>
          </form>

          {error && (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-100 bg-rose-50 p-3.5 text-sm text-rose-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}
        </section>

        {/* Loading */}
        {loading && (
          <section
            className={`${cardClass} animate-pulse space-y-4 p-5 sm:p-6`}
          >
            <div className="h-5 w-40 rounded bg-slate-200" />
            <div className="h-20 rounded-xl bg-slate-100" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="h-16 rounded-xl bg-slate-100" />
              <div className="h-16 rounded-xl bg-slate-100" />
            </div>
          </section>
        )}

        {/* Nothing searched yet */}
        {!result && !loading && !error && (
          <section className="grid gap-3 sm:grid-cols-3">
            {[
              {
                icon: <Hash size={20} />,
                title: t("Enter your number", "Saisissez votre numéro"),
                text: t(
                  "It is in the message or receipt you received.",
                  "Il figure dans le message ou le reçu que vous avez reçu.",
                ),
              },
              {
                icon: <Navigation size={20} />,
                title: t("Follow every step", "Suivez chaque étape"),
                text: t(
                  "See where your shipment is right now.",
                  "Voyez où se trouve votre expédition en ce moment.",
                ),
              },
              {
                icon: <CalendarCheck size={20} />,
                title: t(
                  "Know the delivery date",
                  "Connaissez la date de livraison",
                ),
                text: t(
                  "Check the expected delivery day.",
                  "Consultez le jour de livraison prévu.",
                ),
              },
            ].map((item) => (
              <div key={item.title} className={`${cardClass} p-5 text-center`}>
                <div
                  className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${brand}14`, color: brand }}
                >
                  {item.icon}
                </div>
                <p className="text-sm font-bold text-slate-800">{item.title}</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {item.text}
                </p>
              </div>
            ))}
          </section>
        )}

        {/* Result */}
        {result && (
          <>
            <section className={`${cardClass} overflow-hidden`}>
              {/* Number + status */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {t("Tracking number", "Numéro de suivi")}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <p className="break-all text-xl font-bold tracking-tight text-slate-900">
                      {result.trackingNumber}
                    </p>
                    <button
                      type="button"
                      onClick={() => void copyNumber()}
                      title={t("Copy number", "Copier le numéro")}
                      aria-label={t("Copy number", "Copier le numéro")}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                      {copied ? (
                        <Check size={14} className="text-emerald-600" />
                      ) : (
                        <Copy size={14} />
                      )}
                    </button>
                  </div>
                </div>

                <span
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-white shadow-sm"
                  style={{ backgroundColor: result.status.color || brand }}
                >
                  <span className="h-2 w-2 rounded-full bg-white/90" />
                  {result.status.label}
                </span>
              </div>

              <div className="p-5 sm:p-6">
                {result.status.isException && (
                  <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-100 bg-amber-50 p-3.5 text-sm text-amber-800">
                    <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                    <p>
                      {t(
                        "There is an update on your shipment. Please contact us if you need help.",
                        "Votre expédition a été mise à jour. Contactez-nous si vous avez besoin d'aide.",
                      )}
                    </p>
                  </div>
                )}

                {/* Route */}
                <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <MapPin size={12} />
                      {t("From", "De")}
                    </p>
                    <p className="mt-1 break-words text-base font-bold text-slate-900">
                      {result.origin.city}
                    </p>
                    {result.origin.country && (
                      <p className="text-xs text-slate-500">
                        {result.origin.country}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <span className="hidden h-px w-8 border-t-2 border-dashed border-slate-300 sm:block" />
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-full text-white shadow-md"
                      style={{ backgroundColor: brand }}
                    >
                      <ModeIcon mode={result.cargoMode} />
                    </div>
                    <span className="hidden h-px w-8 border-t-2 border-dashed border-slate-300 sm:block" />
                    <ArrowRight
                      size={16}
                      className="text-slate-400 sm:hidden"
                    />
                  </div>

                  <div className="min-w-0 flex-1 text-right">
                    <p className="flex items-center justify-end gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <Navigation size={12} />
                      {t("To", "À")}
                    </p>
                    <p className="mt-1 break-words text-base font-bold text-slate-900">
                      {result.destination.city}
                    </p>
                    {result.destination.country && (
                      <p className="text-xs text-slate-500">
                        {result.destination.country}
                      </p>
                    )}
                  </div>
                </div>

                {/* Details */}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <InfoTile
                    brand={brand}
                    icon={<CalendarDays size={18} />}
                    label={t("Booked", "Réservée")}
                    value={formatDate(result.bookingDate)}
                  />
                  <InfoTile
                    brand={brand}
                    icon={
                      result.deliveredAt ? (
                        <CalendarCheck size={18} />
                      ) : (
                        <CalendarClock size={18} />
                      )
                    }
                    label={
                      result.deliveredAt
                        ? t("Delivered", "Livrée")
                        : t("Expected delivery", "Livraison prévue")
                    }
                    value={
                      result.deliveredAt
                        ? formatDate(result.deliveredAt)
                        : formatDate(result.expectedDeliveryDate)
                    }
                  />
                  <InfoTile
                    brand={brand}
                    icon={<ModeIcon mode={result.cargoMode} />}
                    label={t("Service", "Service")}
                    value={
                      <>
                        {result.service} · {result.cargoMode}
                      </>
                    }
                  />
                  <InfoTile
                    brand={brand}
                    icon={<Boxes size={18} />}
                    label={t("Packages", "Colis")}
                    value={result.packageCount}
                  />
                </div>

                {/* Progress */}
                {result.steps.length > 0 && (
                  <ol className="mt-7 flex flex-wrap gap-y-4">
                    {result.steps.map((step, index) => (
                      <li
                        key={step.status}
                        className="flex min-w-[88px] flex-1 flex-col items-center text-center"
                      >
                        <div className="flex w-full items-center">
                          <span
                            className={`h-1 flex-1 rounded-full ${index === 0 ? "bg-transparent" : step.reached ? "" : "bg-slate-200"}`}
                            style={
                              index !== 0 && step.reached
                                ? { backgroundColor: brand }
                                : undefined
                            }
                          />
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              step.reached
                                ? "text-white shadow-md"
                                : "bg-slate-200 text-slate-400"
                            } ${step.current ? "ring-4 ring-offset-2" : ""}`}
                            style={
                              step.reached
                                ? ({
                                    backgroundColor: brand,
                                    ["--tw-ring-color" as string]: `${brand}33`,
                                  } as React.CSSProperties)
                                : undefined
                            }
                          >
                            {step.reached ? (
                              <Check size={15} strokeWidth={3} />
                            ) : (
                              index + 1
                            )}
                          </span>
                          <span
                            className={`h-1 flex-1 rounded-full ${
                              index === result.steps.length - 1
                                ? "bg-transparent"
                                : step.reached
                                  ? ""
                                  : "bg-slate-200"
                            }`}
                            style={
                              index !== result.steps.length - 1 &&
                              step.reached &&
                              !step.current
                                ? { backgroundColor: brand }
                                : undefined
                            }
                          />
                        </div>
                        <p
                          className={`mt-2 px-1 text-[11px] leading-tight ${step.reached ? "font-bold text-slate-800" : "text-slate-400"}`}
                        >
                          {step.label}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}

                <p className="mt-6 flex items-center gap-1.5 border-t border-slate-100 pt-4 text-xs text-slate-400">
                  <Clock size={13} />
                  {t("Last updated", "Dernière mise à jour")} ·{" "}
                  {formatDateTime(result.lastUpdated)}
                </p>
              </div>
            </section>

            {/* History */}
            <section className={`${cardClass} p-5 sm:p-6`}>
              <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${brand}14`, color: brand }}
                >
                  <History size={19} />
                </div>
                <h2 className="text-lg font-bold tracking-tight text-slate-800">
                  {t("Shipment history", "Historique de l'expédition")}
                </h2>
              </div>

              {result.events.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <Clock size={22} />
                  </div>
                  <p className="text-sm text-slate-500">
                    {t("No updates yet.", "Aucune mise à jour pour le moment.")}
                  </p>
                </div>
              ) : (
                <ol>
                  {result.events.map((event, index) => {
                    const last = index === result.events.length - 1;
                    const color = event.color || brand;

                    return (
                      <li
                        key={`${event.status}-${event.time}-${index}`}
                        className="flex gap-4"
                      >
                        {/* dot + line */}
                        <div className="flex flex-col items-center">
                          <span
                            className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${index === 0 ? "ring-4" : ""}`}
                            style={
                              {
                                backgroundColor: color,
                                ["--tw-ring-color" as string]: `${color}33`,
                              } as React.CSSProperties
                            }
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          </span>
                          {!last && (
                            <span className="my-1 w-0.5 flex-1 rounded-full bg-slate-200" />
                          )}
                        </div>

                        <div className={`min-w-0 flex-1 ${last ? "" : "pb-6"}`}>
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                            <p
                              className={`font-bold ${index === 0 ? "text-slate-900" : "text-slate-700"}`}
                            >
                              {event.label}
                            </p>
                            <p className="flex items-center gap-1.5 text-xs text-slate-400">
                              <Clock size={12} />
                              {formatDateTime(event.time)}
                            </p>
                          </div>

                          {event.location && (
                            <p className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-600">
                              <MapPin
                                size={14}
                                className="mt-0.5 shrink-0 text-slate-400"
                              />
                              {event.location}
                            </p>
                          )}

                          {event.note && (
                            <p className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
                              <StickyNote
                                size={14}
                                className="mt-0.5 shrink-0 text-slate-400"
                              />
                              {event.note}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </>
        )}
      </main>

      {/* Footer */}
      <footer
        className={`mx-auto max-w-3xl px-4 pb-10 text-center text-xs text-slate-400 ${embedded ? "hidden" : ""}`}
      >
        {contacts.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
            {contacts.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
              >
                {item.icon}
                {item.value}
              </a>
            ))}
          </div>
        )}
        {branding?.trackingFooterText && <p>{branding.trackingFooterText}</p>}
      </footer>
    </div>
  );
}
