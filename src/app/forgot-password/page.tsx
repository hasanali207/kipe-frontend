"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import AuthCard from "@/components/modules/auth/shared/AuthCard";
import {
  buttonClass,
  inputClass,
  secondaryButton,
} from "@/components/shared/crud-ui";
import { forgotPassword } from "@/services/auth";
import { ArrowLeft, KeyRound, Loader2, Mail, MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";

export default function ForgotPasswordPage() {
  const { t } = useLang();
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(value)) {
      toast.error(
        t("Enter a valid email address", "Saisissez une adresse e-mail valide"),
      );
      return;
    }

    setSending(true);
    try {
      const response = await forgotPassword({ email: value });
      if (response && response.success === false) {
        toast.error(
          response.message ||
            t("Could not send the email", "Impossible d'envoyer l'e-mail"),
        );
        return;
      }
      setSentTo(value);
    } catch (error: any) {
      toast.error(
        error?.message ||
          t(
            "Something went wrong. Try again.",
            "Une erreur est survenue. Réessayez.",
          ),
      );
    } finally {
      setSending(false);
    }
  };

  if (sentTo) {
    return (
      <AuthCard
        tone="success"
        icon={<MailCheck size={28} />}
        title={t("Check your inbox", "Consultez votre boîte mail")}
        subtitle={
          <>
            {t("If an account exists for", "Si un compte existe pour")}{" "}
            <b className="text-slate-700">{sentTo}</b>,{" "}
            {t(
              "you will receive a link to choose a new password. It is valid for a limited time.",
              "vous recevrez un lien pour choisir un nouveau mot de passe. Il est valable pour une durée limitée.",
            )}
          </>
        }
      >
        <div className="space-y-3">
          <Link href="/login" className={`${buttonClass} w-full`}>
            {t("Back to sign in", "Retour à la connexion")}
          </Link>
          <button
            type="button"
            className={`${secondaryButton} w-full`}
            onClick={() => setSentTo("")}
          >
            {t("Use another email", "Utiliser un autre e-mail")}
          </button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={<KeyRound size={28} />}
      title={t("Forgot your password?", "Mot de passe oublié ?")}
      subtitle={t(
        "Enter the email of your account and we will send you a reset link.",
        "Saisissez l'e-mail de votre compte, nous vous enverrons un lien de réinitialisation.",
      )}
    >
      <form onSubmit={submit} className="space-y-5">
        <label className="block text-sm font-semibold text-slate-700">
          {t("Email", "E-mail")}
          <div className="relative">
            <Mail
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] -translate-y-1/2 text-slate-400"
            />
            <input
              type="email"
              autoComplete="email"
              autoFocus
              className={`${inputClass} pl-10`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nom@entreprise.com"
            />
          </div>
        </label>

        <button
          type="submit"
          className={`${buttonClass} w-full`}
          disabled={sending}
        >
          {sending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Mail size={16} />
          )}
          {t("Send the link", "Envoyer le lien")}
        </button>

        <Link
          href="/login"
          className="flex items-center justify-center gap-2 text-sm font-semibold text-[#2384c6] hover:underline"
        >
          <ArrowLeft size={15} />
          {t("Back to sign in", "Retour à la connexion")}
        </Link>
      </form>
    </AuthCard>
  );
}
