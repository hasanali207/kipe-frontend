"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import BrandLogo from "@/components/shared/BrandLogo";
import api from "@/lib/axios";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  PackageSearch,
  Phone,
  SearchCheck,
  TriangleAlert,
  User,
} from "lucide-react";
import Link from "next/link";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";

// "Open a business account" (POST /api/v1/account-requests → Dashboard → Account requests)
// Optional Cloudflare Turnstile bot check: set NEXT_PUBLIC_TURNSTILE_SITE_KEY
// (and TURNSTILE_SECRET_KEY on the backend). Without it the form works without the check.
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

const VOLUMES = ["1-50", "51-200", "201-1000", "1000+"];

type Form = {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  country: string;
  monthlyVolume: string;
  notes: string;
};

const EMPTY: Form = {
  businessName: "",
  contactName: "",
  email: "",
  phone: "",
  street: "",
  city: "",
  state: "",
  country: "Cameroun",
  monthlyVolume: "",
  notes: "",
};

const inputClass =
  "h-12 w-full rounded-xl border bg-[#f3f8fc] px-4 pl-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-sky-200 focus:border-[#2384c6] focus:bg-white focus:ring-4 focus:ring-sky-500/10";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: Record<string, unknown>) => string;
      reset: (id?: string) => void;
    };
  }
}

export default function OpenAccountPage() {
  const { t } = useLang();

  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [serverError, setServerError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReady, setCaptchaReady] = useState(false);
  const captchaRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  useEffect(() => {
    if (
      !TURNSTILE_SITE_KEY ||
      !captchaReady ||
      !captchaRef.current ||
      !window.turnstile ||
      widgetId.current
    ) {
      return;
    }

    widgetId.current = window.turnstile.render(captchaRef.current, {
      sitekey: TURNSTILE_SITE_KEY,
      callback: (token: string) => setCaptchaToken(token),
      "expired-callback": () => setCaptchaToken(""),
    });
  }, [captchaReady]);

  const validate = (value: Form) => {
    const found: Partial<Record<keyof Form, string>> = {};

    if (!value.businessName.trim())
      found.businessName = t(
        "Enter your business name",
        "Saisissez le nom de l'entreprise",
      );
    if (!value.contactName.trim())
      found.contactName = t("Enter your name", "Saisissez votre nom");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email.trim())) {
      found.email = t(
        "Enter a valid email address",
        "Saisissez une adresse e-mail valide",
      );
    }
    if (!/^\+?\d{8,15}$/.test(value.phone.replace(/[\s().-]/g, ""))) {
      found.phone = t(
        "Enter a valid phone number",
        "Saisissez un numéro de téléphone valide",
      );
    }
    if (!value.street.trim())
      found.street = t("Enter the address", "Saisissez l'adresse");
    if (!value.city.trim())
      found.city = t("Enter the city", "Saisissez la ville");

    return found;
  };

  const set =
    (key: keyof Form) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => {
      setForm((prev) => ({ ...prev, [key]: e.target.value }));
      if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setServerError(
        t(
          "Please complete the security check.",
          "Veuillez valider le contrôle de sécurité.",
        ),
      );
      return;
    }

    setSending(true);

    try {
      await api.post("/api/v1/account-requests", {
        businessName: form.businessName.trim(),
        contactName: form.contactName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        street: form.street.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        country: form.country.trim(),
        zip: "",
        ...(form.monthlyVolume && { monthlyVolume: form.monthlyVolume }),
        ...(form.notes.trim() && { notes: form.notes.trim() }),
        ...(captchaToken && { turnstileToken: captchaToken }),
      });

      setDone(true);
    } catch (error: any) {
      setServerError(
        error?.response?.data?.message ||
          t(
            "We could not send your request. Please try again.",
            "Nous n'avons pas pu envoyer votre demande. Réessayez.",
          ),
      );
      if (widgetId.current) window.turnstile?.reset(widgetId.current);
      setCaptchaToken("");
    } finally {
      setSending(false);
    }
  };

  const steps = [
    {
      icon: SearchCheck,
      title: t("We review your request", "Nous étudions votre demande"),
      text: t(
        "Usually within 1 business day.",
        "En général sous 1 jour ouvré.",
      ),
    },
    {
      icon: KeyRound,
      title: t("Set your password", "Créez votre mot de passe"),
      text: t(
        "Once approved, we email you a link.",
        "Une fois validée, vous recevez un lien par e-mail.",
      ),
    },
    {
      icon: PackageSearch,
      title: t("Follow everything online", "Suivez tout en ligne"),
      text: t(
        "Shipments, invoices and payments in one place.",
        "Expéditions, factures et paiements au même endroit.",
      ),
    },
  ];

  const field = (
    key: keyof Form,
    label: string,
    icon: React.ReactNode,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <div>
      <label
        htmlFor={`oa-${key}`}
        className="mb-2 block text-sm font-semibold text-[#123c68]"
      >
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
          {icon}
        </span>
        <input
          id={`oa-${key}`}
          value={form[key]}
          onChange={set(key)}
          disabled={sending}
          aria-invalid={!!errors[key]}
          className={`${inputClass} ${errors[key] ? "border-rose-300 bg-rose-50/40" : "border-slate-200"}`}
          {...props}
        />
      </div>
      {errors[key] && (
        <p className="mt-1.5 text-xs font-medium text-rose-600">
          {errors[key]}
        </p>
      )}
    </div>
  );

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f3f8fc] px-4 py-8 sm:px-6 lg:px-10">
      {TURNSTILE_SITE_KEY && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="afterInteractive"
          onLoad={() => setCaptchaReady(true)}
        />
      )}

      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-sky-100 blur-[100px]" />

      <div className="relative mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link href="/" aria-label="COTEX">
            <BrandLogo />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-slate-500 transition hover:bg-white hover:text-[#2384c6]"
          >
            <ArrowLeft size={16} />
            {t("Back to Home", "Retour à l'accueil")}
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <aside className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1e5a96] via-[#2384c6] to-[#20a9e8] p-8 text-white shadow-[0_30px_80px_rgba(35,132,198,0.3)] sm:p-10">
            <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border-[45px] border-white/[0.07]" />

            <p className="relative text-xs font-bold uppercase tracking-[0.18em] text-sky-100">
              {t("Business account", "Compte professionnel")}
            </p>
            <h1 className="relative mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {t("Ship more, manage less.", "Expédiez plus, gérez moins.")}
            </h1>
            <p className="relative mt-4 text-sm leading-7 text-sky-50/90">
              {t(
                "Importers and companies who ship regularly get an online space to follow their shipments, invoices and payments.",
                "Les importateurs et entreprises qui expédient régulièrement disposent d'un espace en ligne pour suivre leurs expéditions, factures et paiements.",
              )}
            </p>

            <ol className="relative mt-9 space-y-4">
              {steps.map(({ icon: Icon, title, text }, index) => (
                <li
                  key={title}
                  className="flex gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
                    <Icon size={20} />
                  </span>
                  <span>
                    <span className="block text-sm font-bold">
                      {index + 1}. {title}
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-sky-50/85">
                      {text}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </aside>

          <section className="overflow-hidden rounded-[28px] border border-white bg-white shadow-[0_25px_70px_rgba(30,71,116,0.12)]">
            <div className="h-1.5 bg-gradient-to-r from-[#2384c6] via-[#20a9e8] to-[#e3262e]" />

            <div className="p-6 sm:p-9">
              {done ? (
                <div className="py-10 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <CheckCircle2 size={32} />
                  </div>
                  <h2 className="mt-5 text-2xl font-bold text-[#123c68]">
                    {t("Request received", "Demande reçue")}
                  </h2>
                  <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
                    {t(
                      "Thank you! We will review your request within 1 business day. Once approved, you will get an email to set your password.",
                      "Merci ! Nous étudions votre demande sous 1 jour ouvré. Une fois validée, vous recevrez un e-mail pour créer votre mot de passe.",
                    )}
                  </p>
                  <Link
                    href="/"
                    className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#2384c6] to-[#20a9e8] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/30"
                  >
                    {t("Back to Home", "Retour à l'accueil")}
                  </Link>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-5" noValidate>
                  <div>
                    <h2 className="text-2xl font-bold text-[#123c68]">
                      {t(
                        "Open a business account",
                        "Ouvrir un compte professionnel",
                      )}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {t(
                        "All fields marked * are required.",
                        "Les champs marqués * sont obligatoires.",
                      )}
                    </p>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    {field(
                      "businessName",
                      `${t("Business name", "Nom de l'entreprise")} *`,
                      <Building2 size={17} />,
                      {
                        autoComplete: "organization",
                        maxLength: 150,
                      },
                    )}
                    {field(
                      "contactName",
                      `${t("Your name", "Votre nom")} *`,
                      <User size={17} />,
                      {
                        autoComplete: "name",
                        maxLength: 100,
                      },
                    )}
                    {field(
                      "email",
                      `${t("Email", "E-mail")} *`,
                      <Mail size={17} />,
                      {
                        type: "email",
                        autoComplete: "email",
                        maxLength: 150,
                        placeholder: "you@company.com",
                      },
                    )}
                    {field(
                      "phone",
                      `${t("Phone / WhatsApp", "Téléphone / WhatsApp")} *`,
                      <Phone size={17} />,
                      {
                        type: "tel",
                        autoComplete: "tel",
                        maxLength: 30,
                        placeholder: "+237 6XX XX XX XX",
                      },
                    )}
                  </div>

                  {field(
                    "street",
                    `${t("Address", "Adresse")} *`,
                    <MapPin size={17} />,
                    {
                      autoComplete: "street-address",
                      maxLength: 200,
                      placeholder: t("Street, district", "Rue, quartier"),
                    },
                  )}

                  <div className="grid gap-5 sm:grid-cols-3">
                    {field(
                      "city",
                      `${t("City", "Ville")} *`,
                      <MapPin size={17} />,
                      {
                        autoComplete: "address-level2",
                        maxLength: 100,
                        placeholder: "Douala",
                      },
                    )}
                    {field(
                      "state",
                      t("Region", "Région"),
                      <MapPin size={17} />,
                      {
                        autoComplete: "address-level1",
                        maxLength: 100,
                        placeholder: "Littoral",
                      },
                    )}
                    {field(
                      "country",
                      t("Country", "Pays"),
                      <MapPin size={17} />,
                      {
                        autoComplete: "country-name",
                        maxLength: 100,
                      },
                    )}
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="oa-volume"
                        className="mb-2 block text-sm font-semibold text-[#123c68]"
                      >
                        {t("Shipments per month", "Expéditions par mois")}
                      </label>
                      <select
                        id="oa-volume"
                        value={form.monthlyVolume}
                        onChange={set("monthlyVolume")}
                        disabled={sending}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-[#f3f8fc] px-4 text-sm text-slate-900 outline-none transition focus:border-[#2384c6] focus:bg-white focus:ring-4 focus:ring-sky-500/10"
                      >
                        <option value="">
                          {t("Not sure", "Je ne sais pas")}
                        </option>
                        {VOLUMES.map((volume) => (
                          <option key={volume} value={volume}>
                            {volume}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="oa-notes"
                        className="mb-2 block text-sm font-semibold text-[#123c68]"
                      >
                        {t("Anything else?", "Autre chose ?")}
                      </label>
                      <input
                        id="oa-notes"
                        value={form.notes}
                        onChange={set("notes")}
                        disabled={sending}
                        maxLength={1000}
                        placeholder={t(
                          "Goods, routes...",
                          "Marchandises, itinéraires...",
                        )}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-[#f3f8fc] px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#2384c6] focus:bg-white focus:ring-4 focus:ring-sky-500/10"
                      />
                    </div>
                  </div>

                  {TURNSTILE_SITE_KEY && <div ref={captchaRef} />}

                  {serverError && (
                    <p
                      className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                      role="alert"
                    >
                      <TriangleAlert size={18} className="mt-0.5 shrink-0" />
                      {serverError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={sending}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2384c6] to-[#20a9e8] text-sm font-bold text-white shadow-lg shadow-sky-500/30 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {sending && <Loader2 size={17} className="animate-spin" />}
                    {sending
                      ? t("Sending...", "Envoi...")
                      : t("Send my request", "Envoyer ma demande")}
                  </button>

                  <p className="text-center text-xs text-slate-500">
                    {t("Already a customer?", "Déjà client ?")}{" "}
                    <Link
                      href="/register"
                      className="font-semibold text-[#2384c6] hover:underline"
                    >
                      {t(
                        "Activate your online access",
                        "Activez votre accès en ligne",
                      )}
                    </Link>
                  </p>
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
