"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import { roleLabel } from "@/app/(WithdashBoardLayOut)/roleAccess";
import {
  Field,
  PageHeader,
  buttonClass,
  cardClass,
  errorMessage,
  inputClass,
  secondaryButton,
} from "@/components/shared/crud-ui";
import api from "@/lib/axios";
import {
  CalendarDays,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

type UserProfile = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  preferredLocale: string;
  isActive: boolean;
  createdAt: string;
  branch?: { name?: string } | null;
};

const API = "/api/v1/user/profile/me";
const emptyPasswords = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

function PasswordInput({
  value,
  onChange,
  autoComplete,
}: {
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        className={`${inputClass} pr-11`}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute right-3 top-1/2 mt-[3px] -translate-y-1/2 text-slate-400 hover:text-[#e5007d]"
        aria-label={show ? "Hide" : "Show"}
      >
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}

export default function ProfilePage() {
  const { t, lang } = useLang();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    preferredLocale: "FR",
  });
  const [passwords, setPasswords] = useState(emptyPasswords);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const applyProfile = (user: UserProfile) => {
    setProfile(user);
    setForm({
      name: user.name ?? "",
      phone: user.phone ?? "",
      preferredLocale: user.preferredLocale || "FR",
    });
  };

  useEffect(() => {
    api
      .get(API)
      .then((res) => applyProfile(res.data.data))
      .catch((error) =>
        toast.error(
          errorMessage(
            error,
            t(
              "Could not load your profile",
              "Impossible de charger votre profil",
            ),
          ),
        ),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error(t("Name is required", "Le nom est obligatoire"));
      return;
    }
    setSavingProfile(true);
    try {
      const res = await api.patch(API, {
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        preferredLocale: form.preferredLocale,
      });
      applyProfile(res.data.data);
      toast.success(t("Profile updated", "Profil mis à jour"));
    } catch (error) {
      toast.error(
        errorMessage(error, t("Could not save", "Échec de l'enregistrement")),
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (passwords.newPassword.length < 8) {
      toast.error(
        t(
          "The new password needs at least 8 characters",
          "Le nouveau mot de passe doit faire au moins 8 caractères",
        ),
      );
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error(
        t(
          "The two passwords do not match",
          "Les deux mots de passe ne correspondent pas",
        ),
      );
      return;
    }
    setSavingPassword(true);
    try {
      await api.patch(`${API}/password`, {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords(emptyPasswords);
      toast.success(t("Password changed", "Mot de passe modifié"));
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t(
            "Could not change the password",
            "Impossible de changer le mot de passe",
          ),
        ),
      );
    } finally {
      setSavingPassword(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-sm font-medium text-slate-500">
        <Loader2 size={20} className="animate-spin text-[#e5007d]" />
        {t("Loading profile...", "Chargement du profil...")}
      </div>
    );
  }

  const initials = profile.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const strength = (() => {
    const p = passwords.newPassword;
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score++;
    if (/\d/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    return score;
  })();

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          icon={<UserRound size={15} />}
          eyebrow={t("Account", "Compte")}
          title={t("My profile", "Mon profil")}
          subtitle={t(
            "Your details, language and password.",
            "Vos informations, votre langue et votre mot de passe.",
          )}
        />

        <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
          <aside className={`${cardClass} h-fit`}>
            <div className="flex flex-col items-center text-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#e5007d] to-[#ff3d9e] text-2xl font-bold text-white shadow-lg shadow-pink-500/25">
                {initials}
              </span>
              <h2 className="mt-4 text-lg font-bold text-slate-800">
                {profile.name}
              </h2>
              <span className="mt-2 rounded-full bg-pink-50 px-3 py-1 text-xs font-bold text-[#e5007d] ring-1 ring-pink-100">
                {roleLabel(profile.role, lang)}
              </span>
            </div>

            <dl className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
              {[
                { icon: Mail, value: profile.email },
                { icon: Phone, value: profile.phone || "—" },
                {
                  icon: ShieldCheck,
                  value: profile.isActive
                    ? t("Active account", "Compte actif")
                    : t("Disabled account", "Compte désactivé"),
                },
                {
                  icon: CalendarDays,
                  value: `${t("Since", "Depuis le")} ${new Date(profile.createdAt).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB")}`,
                },
              ].map(({ icon: Icon, value }, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 text-slate-600"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-[#e5007d]">
                    <Icon size={15} />
                  </span>
                  <span className="truncate">{value}</span>
                </div>
              ))}
              {profile.branch?.name && (
                <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
                  {t("Branch", "Agence")} :{" "}
                  <b className="text-slate-700">{profile.branch.name}</b>
                </p>
              )}
            </dl>
          </aside>

          <div className="space-y-6">
            <form onSubmit={saveProfile} className={cardClass}>
              <h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-slate-800">
                <UserRound size={18} className="text-[#e5007d]" />
                {t("My details", "Mes informations")}
              </h2>
              <div className="grid gap-5 md:grid-cols-2">
                <Field label={`${t("Full name", "Nom complet")} *`}>
                  <input
                    className={inputClass}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    maxLength={100}
                  />
                </Field>
                <Field
                  label={t("Email", "E-mail")}
                  hint={t(
                    "Ask an administrator to change it.",
                    "Demandez à un administrateur pour le modifier.",
                  )}
                >
                  <input
                    className={`${inputClass} bg-slate-50 text-slate-500`}
                    value={profile.email}
                    disabled
                  />
                </Field>
                <Field label={t("Phone", "Téléphone")}>
                  <input
                    className={inputClass}
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="+224 6XX XX XX XX"
                  />
                </Field>
                <Field label={t("Language for emails", "Langue des e-mails")}>
                  <select
                    className={inputClass}
                    value={form.preferredLocale}
                    onChange={(e) =>
                      setForm({ ...form, preferredLocale: e.target.value })
                    }
                  >
                    <option value="FR">Français</option>
                    <option value="EN">English</option>
                  </select>
                </Field>
              </div>
              <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  className={secondaryButton}
                  onClick={() => applyProfile(profile)}
                >
                  {t("Cancel", "Annuler")}
                </button>
                <button
                  type="submit"
                  className={buttonClass}
                  disabled={savingProfile}
                >
                  {savingProfile ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  {t("Save", "Enregistrer")}
                </button>
              </div>
            </form>

            <form
              id="security"
              onSubmit={savePassword}
              className={`${cardClass} scroll-mt-24`}
            >
              <h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-slate-800">
                <KeyRound size={18} className="text-[#e5007d]" />
                {t("Change password", "Changer le mot de passe")}
              </h2>
              <div className="grid gap-5 md:grid-cols-3">
                <Field label={t("Current password", "Mot de passe actuel")}>
                  <PasswordInput
                    value={passwords.currentPassword}
                    autoComplete="current-password"
                    onChange={(v) =>
                      setPasswords({ ...passwords, currentPassword: v })
                    }
                  />
                </Field>
                <Field label={t("New password", "Nouveau mot de passe")}>
                  <PasswordInput
                    value={passwords.newPassword}
                    autoComplete="new-password"
                    onChange={(v) =>
                      setPasswords({ ...passwords, newPassword: v })
                    }
                  />
                </Field>
                <Field label={t("Confirm", "Confirmer")}>
                  <PasswordInput
                    value={passwords.confirmPassword}
                    autoComplete="new-password"
                    onChange={(v) =>
                      setPasswords({ ...passwords, confirmPassword: v })
                    }
                  />
                </Field>
              </div>
              {passwords.newPassword && (
                <div className="mt-4 flex items-center gap-3">
                  <div className="flex flex-1 gap-1.5">
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        className={`h-1.5 flex-1 rounded-full ${
                          i < strength
                            ? strength <= 1
                              ? "bg-rose-400"
                              : strength <= 2
                                ? "bg-amber-400"
                                : "bg-emerald-500"
                            : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {strength <= 1
                      ? t("Weak", "Faible")
                      : strength <= 2
                        ? t("Fair", "Moyen")
                        : t("Strong", "Fort")}
                  </span>
                </div>
              )}
              <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
                <button
                  type="submit"
                  className={buttonClass}
                  disabled={savingPassword || !passwords.currentPassword}
                >
                  {savingPassword ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <KeyRound size={16} />
                  )}
                  {t("Change password", "Changer le mot de passe")}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
