"use client";

import { useSection, useWebsite } from "@/components/website/WebsiteProvider";
import { sendOrQueue } from "@/lib/offline/outbox";
import { telLink } from "@/lib/website";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CloudOff,
  Loader2,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  TriangleAlert,
} from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { useLang } from "./LanguageProvider";
import { Eyebrow, Highlight, TriBar } from "./parts";

// ========================================
// QUOTE REQUEST FORM ("Get a quote")
// Sends to POST /api/v1/quote-requests → Dashboard → Quote requests.
// Texts: Dashboard → Website → Home → Quote form
// Without internet the request is kept on the device and sent automatically later.
// ========================================

const fieldClass =
  "h-12 w-full rounded-full border border-transparent bg-[#f7f5fb] px-5 text-sm text-slate-800 outline-none ring-1 ring-[#0a1a44]/5 transition placeholder:text-slate-400 hover:ring-[#e5007d]/30 focus:bg-white focus:ring-2 focus:ring-[#e5007d]";

const labelClass =
  "mb-2 ml-4 block text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0a1a44]/70";

// values are sent to the backend as-is: keep them
const SERVICES = [
  { value: "SEA", label: ["Ocean Shipping", "Transport Maritime"] },
  { value: "AIR", label: ["Air Freight", "Fret Aérien"] },
  { value: "ROAD", label: ["Trucking", "Camionnage"] },
  { value: "CUSTOMS", label: ["Customs Clearance", "Dédouanement"] },
  { value: "LOGISTICS", label: ["Logistics & Warehousing", "Logistique & Entreposage"] },
  { value: "PURCHASE", label: ["Central Purchasing", "Centrale d'Achat"] },
] as const;

type Result =
  { kind: "sent"; number: string | null } | { kind: "queued" } | null;

export default function Quote({ compact = false }: { compact?: boolean }) {
  const { t, lang } = useLang();
  const { settings } = useWebsite();
  const section = useSection("home.quote");

  const [loading, setLoading] = useState(false);
  const [service, setService] = useState<string>("SEA");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result>(null);

  if (section.hidden) return null;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = e.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) || "").trim();

    const phone = value("phone");

    if (!/^\+?\d{8,15}$/.test(phone.replace(/[\s().-]/g, ""))) {
      setError(
        t(
          "Please enter a valid phone number.",
          "Veuillez saisir un numéro de téléphone valide.",
        ),
      );
      return;
    }

    const body = {
      name: value("name"),
      companyName: value("companyName"),
      phone,
      email: value("email"),
      service,
      origin: value("origin"),
      destination: value("destination"),
      weightKg: value("weightKg"),
      details: value("details"),
      locale: lang === "en" ? "EN" : "FR",
      source: typeof window !== "undefined" ? window.location.pathname : "",
      website: value("website"), // honeypot
    };

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await sendOrQueue<{
        message?: string;
        data?: { quoteNumber?: string | null };
      }>({
        url: "/api/v1/quote-requests",
        method: "POST",
        body,
        label: `${t("Quote request", "Demande de cotation")} · ${body.name}`,
      });

      if (response.queued) {
        setResult({ kind: "queued" });
        form.reset();
        setService("SEA");
        return;
      }

      if (!response.ok) {
        setError(
          response.status === 429
            ? t(
                "Too many requests. Please wait a few minutes and try again.",
                "Trop de demandes. Patientez quelques minutes et réessayez.",
              )
            : response.data?.message ||
                t(
                  "We could not send your request. Please check the form and try again.",
                  "Nous n'avons pas pu envoyer votre demande. Vérifiez le formulaire et réessayez.",
                ),
        );
        return;
      }

      setResult({
        kind: "sent",
        number: response.data?.data?.quoteNumber ?? null,
      });
      form.reset();
      setService("SEA");
    } catch {
      setError(
        t(
          "We could not send your request. Please try again or contact us directly.",
          "Nous n'avons pas pu envoyer votre demande. Réessayez ou contactez-nous directement.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  const contactItems = [
    settings.phone && {
      icon: Phone,
      label: t("Phone", "Téléphone"),
      value: settings.phone,
      href: telLink(settings.phone),
    },
    settings.whatsapp && {
      icon: Phone,
      label: "WhatsApp",
      value: settings.whatsapp,
      href: telLink(settings.whatsapp),
    },
    settings.email && {
      icon: Mail,
      label: "Email",
      value: settings.email,
      href: `mailto:${settings.email}`,
    },
    settings.address && {
      icon: MapPin,
      label: t("Address", "Adresse"),
      value: settings.address,
      href: null,
    },
    {
      icon: Clock,
      label: t("Opening hours", "Horaires"),
      value:
        settings.businessHours ||
        t("Mon - Sat : 9:00 - 17:00", "Lun - Sam : 9:00 - 17:00"),
      href: null,
    },
  ].filter(Boolean) as {
    icon: typeof Phone;
    label: string;
    value: string;
    href: string | null | undefined;
  }[];

  return (
    <section
      id="quote"
      className="relative isolate scroll-mt-24 overflow-hidden bg-[#f7f5fb] px-5 py-20 sm:px-8 sm:py-24 lg:px-10"
    >
      <div className="pointer-events-none absolute -left-32 top-0 -z-10 h-96 w-96 rounded-full bg-[#fbb417]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-0 -z-10 h-96 w-96 rounded-full bg-[#00bfe0]/15 blur-3xl" />

      <div className={`mx-auto grid max-w-[1400px] gap-10 lg:gap-16 ${compact ? "" : "lg:grid-cols-[0.8fr_1.2fr]"}`}>
        {!compact && (
          <div className="flex flex-col">
            <Eyebrow>{section.text("subtitle", t("Get a Quote", "Obtenez une Cotation"))}</Eyebrow>

            <h2 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-[#0a1a44] sm:text-5xl">
              <Highlight
                text={section.text("title", t("Let's talk about *your shipment*", "Parlons de *votre expédition*"))}
              />
            </h2>

            <p className="mt-5 max-w-lg text-base leading-8 text-slate-600">
              {section.text(
                "body",
                t(
                  "Fill in the form and our team will get back to you with a quote.",
                  "Remplissez le formulaire et notre équipe vous recontacte avec une cotation.",
                ),
              )}
            </p>

            <div className="mt-8 space-y-3">
              {contactItems.map((item, index) => {
                const Icon = item.icon;
                const accent = ["#e5007d", "#00bfe0", "#fbb417", "#0a1a44", "#e5007d"][index % 5];

                const content = (
                  <div className="group flex items-center gap-4 rounded-full bg-white py-2 pl-2 pr-6 shadow-sm ring-1 ring-[#0a1a44]/5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: accent }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">{item.label}</p>
                      <p className="break-words text-sm font-bold text-[#0a1a44]">{item.value}</p>
                    </div>
                  </div>
                );

                return item.href ? (
                  <a
                    key={`${item.label}-${item.value}`}
                    href={item.href}
                    className="block rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5007d]"
                  >
                    {content}
                  </a>
                ) : (
                  <div key={`${item.label}-${item.value}`}>{content}</div>
                );
              })}
            </div>
          </div>
        )}

        <div className="relative overflow-hidden rounded-[36px] bg-white shadow-[0_30px_80px_rgba(10,26,68,0.12)] ring-1 ring-[#0a1a44]/5">
          <TriBar className="h-1.5" />

          <div className="p-6 sm:p-9 lg:p-10">
            <div className="mb-7 flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0a1a44] text-white">
                <MessageSquareText className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-[#0a1a44] sm:text-2xl">
                  {t("Tell us about your project", "Parlez-nous de votre projet")}
                </h3>
                <p className="mt-0.5 text-sm text-slate-500">
                  {t("It only takes a minute. Free and without commitment.", "Une minute suffit. Gratuit et sans engagement.")}
                </p>
              </div>
            </div>

            {result ? (
              <div
                role="status"
                className={`rounded-[28px] border p-6 text-center ${
                  result.kind === "sent" ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"
                }`}
              >
                <div
                  className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${
                    result.kind === "sent" ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"
                  }`}
                >
                  {result.kind === "sent" ? <CheckCircle2 size={28} /> : <CloudOff size={28} />}
                </div>

                <h4 className="text-lg font-extrabold text-[#0a1a44]">
                  {result.kind === "sent"
                    ? t("Thank you! Your request was sent.", "Merci ! Votre demande a bien été envoyée.")
                    : t("You are offline", "Vous êtes hors ligne")}
                </h4>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
                  {result.kind === "sent"
                    ? t("Our team will contact you shortly.", "Notre équipe vous recontacte très bientôt.")
                    : t(
                        "Your request is saved on this device and will be sent automatically as soon as you are back online.",
                        "Votre demande est enregistrée sur cet appareil et sera envoyée automatiquement dès le retour de la connexion.",
                      )}
                </p>

                {result.kind === "sent" && result.number && (
                  <p className="mt-4 inline-flex rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#e5007d] shadow-sm">
                    {t("Request number", "Numéro de demande")} : {result.number}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="mt-5 block w-full text-sm font-bold text-[#e5007d] hover:underline"
                >
                  {t("Send another request", "Envoyer une autre demande")}
                </button>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-5" noValidate={false}>
                {/* honeypot: hidden from people, bots fill it */}
                <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
                  <label>
                    Website
                    <input name="website" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="quote-name" className={labelClass}>
                      {t("Full name", "Nom complet")} *
                    </label>
                    <input
                      id="quote-name"
                      name="name"
                      placeholder={t("Your full name", "Votre nom complet")}
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={120}
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="quote-company" className={labelClass}>
                      {t("Company", "Entreprise")}
                    </label>
                    <input
                      id="quote-company"
                      name="companyName"
                      placeholder={t("Optional", "Facultatif")}
                      autoComplete="organization"
                      maxLength={150}
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="quote-phone" className={labelClass}>
                      {t("Phone / WhatsApp", "Téléphone / WhatsApp")} *
                    </label>
                    <input
                      id="quote-phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      placeholder="+224 6XX XX XX XX"
                      autoComplete="tel"
                      required
                      maxLength={30}
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="quote-email" className={labelClass}>
                      {t("Email address", "Adresse e-mail")}
                    </label>
                    <input
                      id="quote-email"
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      maxLength={150}
                      className={fieldClass}
                    />
                  </div>
                </div>

                <div>
                  <p className={labelClass}>{t("Service", "Service")} *</p>
                  <div className="flex flex-wrap gap-2" role="radiogroup">
                    {SERVICES.map((item) => {
                      const active = service === item.value;

                      return (
                        <button
                          key={item.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setService(item.value)}
                          className={`rounded-full px-4 py-2.5 text-sm font-bold transition ${
                            active
                              ? "bg-[#e5007d] text-white shadow-md shadow-[#e5007d]/30"
                              : "bg-[#f7f5fb] text-slate-600 ring-1 ring-[#0a1a44]/5 hover:text-[#e5007d] hover:ring-[#e5007d]/30"
                          }`}
                        >
                          {t(item.label[0], item.label[1])}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-3">
                  <div>
                    <label htmlFor="quote-origin" className={labelClass}>
                      {t("From", "Départ")}
                    </label>
                    <input
                      id="quote-origin"
                      name="origin"
                      placeholder={t("e.g. Shanghai, China", "ex. Shanghai, Chine")}
                      maxLength={150}
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="quote-destination" className={labelClass}>
                      {t("To", "Arrivée")}
                    </label>
                    <input
                      id="quote-destination"
                      name="destination"
                      placeholder={t("e.g. Conakry", "ex. Conakry")}
                      maxLength={150}
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="quote-weight" className={labelClass}>
                      {t("Weight (kg)", "Poids (kg)")}
                    </label>
                    <input
                      id="quote-weight"
                      name="weightKg"
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      placeholder="500"
                      className={fieldClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="quote-details" className={labelClass}>
                    {t("Shipment details", "Détails de l'expédition")}
                  </label>
                  <textarea
                    id="quote-details"
                    name="details"
                    placeholder={t("Goods, quantity, preferred date...", "Marchandises, quantité, date souhaitée...")}
                    rows={4}
                    maxLength={3000}
                    className="w-full resize-y rounded-[24px] border border-transparent bg-[#f7f5fb] px-5 py-3 text-sm leading-7 text-slate-800 outline-none ring-1 ring-[#0a1a44]/5 transition placeholder:text-slate-400 hover:ring-[#e5007d]/30 focus:bg-white focus:ring-2 focus:ring-[#e5007d]"
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="flex items-start gap-3 rounded-[20px] border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700"
                  >
                    <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#e5007d] py-4 text-sm font-extrabold uppercase tracking-wide text-white shadow-[0_12px_30px_rgba(229,0,125,0.35)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#ff1a8f] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      {t("Sending request...", "Envoi en cours...")}
                    </>
                  ) : (
                    <>
                      {t("Send my request", "Envoyer ma demande")}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <p className="text-center text-xs leading-5 text-slate-400">
                  * {t("Required fields", "Champs obligatoires")} ·{" "}
                  {t(
                    "Your details are only used to answer your request.",
                    "Vos données servent uniquement à répondre à votre demande.",
                  )}
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
