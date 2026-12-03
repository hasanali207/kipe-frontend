"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import BrandLogo from "@/components/shared/BrandLogo";
import api from "@/lib/axios";
import {
  ArrowLeft,
  Loader2,
  Mail,
  MailCheck,
  PackageSearch,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";

// Customer portal sign-up.
// Only existing customers can get an account: they enter the email we have on file
// and receive a link to set their password (same flow as a staff invite).
export default function CustomerSignupPage() {
  const { t } = useLang();

  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    const value = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      toast.error(
        t(
          "Please enter a valid email address.",
          "Veuillez saisir une adresse e-mail valide.",
        ),
      );
      return;
    }

    setSending(true);

    try {
      await api.post("/api/v1/auth/customer-signup", { email: value });
      setSent(true);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          t(
            "Something went wrong. Please try again.",
            "Une erreur s'est produite. Réessayez.",
          ),
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f8fc] px-4 py-8">
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-sky-100 blur-[100px]" />

      <div className="relative w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link href="/" aria-label="COTEX">
            <BrandLogo />
          </Link>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-white bg-white shadow-[0_25px_70px_rgba(30,71,116,0.12)]">
          <div className="h-1.5 bg-gradient-to-r from-[#2384c6] via-[#20a9e8] to-[#e3262e]" />

          <div className="p-6 sm:p-8">
            {sent ? (
              <div className="text-center">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
                  <MailCheck className="h-8 w-8 text-emerald-600" />
                </div>
                <h1 className="text-2xl font-bold text-[#123c68]">
                  {t("Check your email", "Vérifiez vos e-mails")}
                </h1>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {t("If", "Si")} <strong>{email.trim()}</strong>{" "}
                  {t(
                    "is the email on your shipments, we have sent you a link to set your password. The link is valid for 3 days.",
                    "est l'adresse de vos expéditions, nous vous avons envoyé un lien pour créer votre mot de passe. Le lien est valable 3 jours.",
                  )}
                </p>
                <p className="mt-3 text-sm leading-6 text-slate-500">
                  {t(
                    "No email after a few minutes? Check your spam folder, or ask our team to send you an invite.",
                    "Pas d'e-mail après quelques minutes ? Regardez dans les spams, ou demandez une invitation à notre équipe.",
                  )}
                </p>
                <Link
                  href="/login"
                  className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#2384c6] to-[#20a9e8] text-sm font-bold text-white shadow-lg shadow-sky-500/30"
                >
                  {t("Go to sign in", "Aller à la connexion")}
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#2384c6]">
                    {t("Customer area", "Espace client")}
                  </p>
                  <h1 className="mt-2 text-2xl font-bold text-[#123c68]">
                    {t(
                      "Activate your online access",
                      "Activez votre accès en ligne",
                    )}
                  </h1>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {t(
                      "Follow your shipments, invoices and payments online. Enter the email address you gave us when you shipped with us.",
                      "Suivez vos expéditions, factures et paiements en ligne. Saisissez l'adresse e-mail donnée lors de vos envois.",
                    )}
                  </p>
                </div>

                <form onSubmit={submit} className="space-y-5">
                  <div>
                    <label
                      htmlFor="email"
                      className="mb-2 block text-sm font-semibold text-[#123c68]"
                    >
                      {t("Email address", "Adresse e-mail")}
                    </label>
                    <div className="relative">
                      <Mail
                        size={18}
                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-12 w-full rounded-xl border border-slate-200 bg-[#f3f8fc] pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#2384c6] focus:bg-white focus:ring-4 focus:ring-sky-500/10"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={sending}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2384c6] to-[#20a9e8] text-sm font-bold text-white shadow-lg shadow-sky-500/30 transition hover:-translate-y-0.5 disabled:opacity-60"
                  >
                    {sending && <Loader2 size={17} className="animate-spin" />}
                    {sending
                      ? t("Sending...", "Envoi...")
                      : t("Send me a link", "Recevoir un lien")}
                  </button>
                </form>

                <div className="mt-6 rounded-2xl bg-[#f3f8fc] p-4 text-xs leading-5 text-slate-500">
                  <p className="flex items-center gap-2 font-semibold text-[#123c68]">
                    <PackageSearch className="h-4 w-4 text-[#2384c6]" />
                    {t(
                      "Just want to track a parcel?",
                      "Vous voulez seulement suivre un colis ?",
                    )}
                  </p>
                  <p className="mt-1">
                    {t("You do not need an account.", "Pas besoin de compte.")}{" "}
                    <Link
                      href="/tracking"
                      className="font-semibold text-[#2384c6] hover:underline"
                    >
                      {t(
                        "Track with your tracking number",
                        "Suivez avec votre numéro",
                      )}
                    </Link>
                  </p>
                </div>

                <p className="mt-6 text-center text-sm text-slate-600">
                  {t("New business?", "Nouvelle entreprise ?")}{" "}
                  <Link
                    href="/open-account"
                    className="font-semibold text-[#2384c6] hover:underline"
                  >
                    {t("Open a business account", "Ouvrir un compte pro")}
                  </Link>
                </p>
                <p className="mt-2 text-center text-sm text-slate-600">
                  {t("Already have an account?", "Déjà un compte ?")}{" "}
                  <Link
                    href="/login"
                    className="font-semibold text-[#2384c6] hover:underline"
                  >
                    {t("Sign in", "Se connecter")}
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-slate-500 transition hover:bg-white hover:text-[#2384c6]"
          >
            <ArrowLeft size={16} />
            {t("Back to Home", "Retour à l'accueil")}
          </Link>
        </div>
      </div>
    </div>
  );
}
