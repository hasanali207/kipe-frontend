"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import AuthCard from "@/components/modules/auth/shared/AuthCard";
import { buttonClass, inputClass } from "@/components/shared/crud-ui";
import { resetPassword } from "@/services/auth";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import toast from "react-hot-toast";

function PasswordField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [show, setShow] = useState(false);
  return (
    <label className="block text-sm font-semibold text-slate-700">
      {label}
      <div className="relative">
        <LockKeyhole
          size={17}
          className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] -translate-y-1/2 text-slate-400"
        />
        <input
          type={show ? "text" : "password"}
          autoComplete="new-password"
          className={`${inputClass} px-10`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-3.5 top-1/2 mt-[3px] -translate-y-1/2 text-slate-400 hover:text-[#2384c6]"
        >
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </label>
  );
}

function ResetPasswordForm() {
  const { t } = useLang();
  const params = useSearchParams();
  const token = params.get("token");
  // the customer-portal invite uses this same page (link ends with &invite=1)
  const isInvite = params.get("invite") === "1";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const checks = [
    {
      ok: password.length >= 8,
      label: t("8 characters or more", "8 caractères ou plus"),
    },
    {
      ok: /[A-Z]/.test(password) && /[a-z]/.test(password),
      label: t("Upper and lower case", "Majuscules et minuscules"),
    },
    { ok: /\d/.test(password), label: t("A number", "Un chiffre") },
    {
      ok: !!confirm && password === confirm,
      label: t("Both passwords match", "Les deux mots de passe correspondent"),
    },
  ];

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    if (password.length < 8) {
      toast.error(
        t(
          "The password needs at least 8 characters",
          "Le mot de passe doit faire au moins 8 caractères",
        ),
      );
      return;
    }
    if (password !== confirm) {
      toast.error(
        t(
          "The two passwords do not match",
          "Les deux mots de passe ne correspondent pas",
        ),
      );
      return;
    }

    setSaving(true);
    try {
      const response = await resetPassword({ token, newPassword: password });
      if (response && response.success === false) {
        toast.error(
          response.message ||
            t(
              "The link is invalid or has expired",
              "Le lien est invalide ou a expiré",
            ),
        );
        return;
      }
      setDone(true);
    } catch (error: any) {
      toast.error(
        error?.message ||
          t(
            "Something went wrong. Try again.",
            "Une erreur est survenue. Réessayez.",
          ),
      );
    } finally {
      setSaving(false);
    }
  };

  if (!token) {
    return (
      <AuthCard
        icon={<AlertTriangle size={28} />}
        title={t("Invalid link", "Lien invalide")}
        subtitle={t(
          "This link is incomplete or has expired. Ask for a new one.",
          "Ce lien est incomplet ou a expiré. Demandez-en un nouveau.",
        )}
      >
        <Link href="/forgot-password" className={`${buttonClass} w-full`}>
          {t("Get a new link", "Recevoir un nouveau lien")}
        </Link>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard
        tone="success"
        icon={<ShieldCheck size={28} />}
        title={
          isInvite
            ? t("Your account is ready", "Votre compte est prêt")
            : t("Password changed", "Mot de passe modifié")
        }
        subtitle={t(
          "You can now sign in with your new password.",
          "Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.",
        )}
      >
        <Link href="/login" className={`${buttonClass} w-full`}>
          {t("Sign in", "Se connecter")}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={<LockKeyhole size={28} />}
      title={
        isInvite
          ? t("Create your password", "Créez votre mot de passe")
          : t("Choose a new password", "Choisissez un nouveau mot de passe")
      }
      subtitle={
        isInvite
          ? t(
              "Welcome to the COTEX customer portal. Choose a password to open your account.",
              "Bienvenue sur l'espace client COTEX. Choisissez un mot de passe pour activer votre compte.",
            )
          : t(
              "Use a password you do not use anywhere else.",
              "Utilisez un mot de passe que vous n'utilisez nulle part ailleurs.",
            )
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <PasswordField
          label={t("New password", "Nouveau mot de passe")}
          value={password}
          onChange={setPassword}
        />
        <PasswordField
          label={t("Confirm the password", "Confirmez le mot de passe")}
          value={confirm}
          onChange={setConfirm}
        />

        <ul className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3">
          {checks.map((check) => (
            <li
              key={check.label}
              className={`flex items-center gap-2 text-xs font-medium ${check.ok ? "text-emerald-600" : "text-slate-400"}`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${check.ok ? "bg-emerald-500" : "bg-slate-300"}`}
              />
              {check.label}
            </li>
          ))}
        </ul>

        <button
          type="submit"
          className={`${buttonClass} w-full`}
          disabled={saving}
        >
          {saving ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <ShieldCheck size={16} />
          )}
          {isInvite
            ? t("Activate my account", "Activer mon compte")
            : t("Save the password", "Enregistrer le mot de passe")}
        </button>
      </form>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
