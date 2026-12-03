"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import { homeFor } from "@/app/(WithdashBoardLayOut)/roleAccess";
import BrandLogo from "@/components/shared/BrandLogo";
import { setUser } from "@/Redux/Features/Auth/authSlice";
import { useAppDispatch } from "@/Redux/hook";
import { loginUser } from "@/services/auth";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Lock,
  Mail,
  PackageSearch,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";

// ==========================================================
// CONSTANTS
// ==========================================================

const BRAND_NAME = "KIPE O-TIME";

// Picture shown in the app preview of the left panel.
const SIDE_IMAGE = "/images/kipe/port.svg";

// Only allow internal paths ("/something"), never "//evil.com" or "https://..."
const getSafeRedirect = (path: string | null) => {
  if (!path) return null;
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  return path;
};

const inputClass =
  "h-12 w-full rounded-full border border-transparent bg-[#f7f5fb] pl-12 text-sm text-slate-900 outline-none ring-1 ring-[#0a1a44]/10 transition placeholder:text-slate-400 hover:ring-[#e5007d]/30 focus:bg-white focus:ring-2 focus:ring-[#e5007d] disabled:cursor-not-allowed disabled:opacity-60";

const labelClass =
  "mb-2 ml-4 block text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0a1a44]/70";

// ==========================================================
// COMPONENT
// ==========================================================

const LoginForm = () => {
  const { t } = useLang();

  const dispatch = useAppDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();

  const redirect = getSafeRedirect(searchParams.get("redirectPath"));

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ==========================================================
  // INPUT CHANGE
  // ==========================================================

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ==========================================================
  // LOGIN
  // ==========================================================

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting) return;

    setIsSubmitting(true);

    try {
      const res = await loginUser({
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      });

      if (!res?.success) {
        toast.error(
          res?.message ||
            t(
              "Login information is incorrect.",
              "Les informations de connexion sont incorrectes.",
            ),
        );
        return;
      }

      // ======================================================
      // BACKEND USER  (id, name, email, role, preferredLocale)
      // ======================================================

      const user = res?.data?.user;

      if (!user) {
        console.error("User missing from login response:", res);
        throw new Error(
          t(
            "User information not found.",
            "Informations utilisateur introuvables.",
          ),
        );
      }

      // ======================================================
      // REDUX USER
      // ======================================================

      dispatch(
        setUser({
          user: {
            id: user.id,
            username: user.email,
            name: user.name,
            email: user.email,
            role: user.role,
            preferredLocale: user.preferredLocale,
          },
          token: res.data.accessToken,
        }),
      );

      toast.success(t("Login successful", "Connexion réussie"));

      // ======================================================
      // REDIRECT
      // First page of the role (app/(WithdashBoardLayOut)/roleAccess.ts)
      // ======================================================

      if (redirect) {
        router.replace(redirect);
        return;
      }

      router.replace(homeFor(user.role));
    } catch (error: any) {
      console.error("LOGIN ERROR:", error);
      toast.error(
        error?.message ||
          t(
            "Login failed. Please try again.",
            "Échec de la connexion. Veuillez réessayer.",
          ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==========================================================
  // UI
  // ==========================================================

  const features = [
    {
      icon: Truck,
      title: t("Shipments", "Expéditions"),
      subtitle: t("Book and follow cargo", "Réserver et suivre le fret"),
    },
    {
      icon: PackageSearch,
      title: t("Tracking", "Suivi"),
      subtitle: t("Status at every step", "Statut à chaque étape"),
    },
    {
      icon: FileText,
      title: t("Billing", "Facturation"),
      subtitle: t("Invoices and payments", "Factures et paiements"),
    },
  ];

  const accents = ["#fbb417", "#e5007d", "#00bfe0"];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f7f5fb] px-4 py-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[#e5007d]/10 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-[#00bfe0]/10 blur-[100px]" />

      <div className="relative mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-7xl items-center gap-8 lg:grid-cols-2 lg:gap-14">
        {/* LEFT — OPS PANEL */}
        <section className="relative isolate hidden min-h-[660px] overflow-hidden rounded-[48px] bg-[#0a1a44] shadow-[0_30px_80px_rgba(10,26,68,0.35)] lg:block">
          <div
            className="absolute inset-0 -z-20 bg-cover bg-center opacity-30"
            style={{ backgroundImage: `url('${SIDE_IMAGE}')` }}
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#0a1a44] via-[#0a1a44]/85 to-transparent" />
          <div className="pointer-events-none absolute -right-28 -top-28 -z-10 h-[340px] w-[340px] opacity-25">
            <span className="absolute left-0 top-[18%] h-[38%] w-[82%] -rotate-45 rounded-full bg-gradient-to-r from-[#fbb417] to-[#e5007d]" />
            <span className="absolute left-[22%] top-[34%] h-[38%] w-[82%] -rotate-45 rounded-full bg-gradient-to-r from-[#00bfe0] to-[#33d6f0] mix-blend-screen" />
          </div>

          <div className="relative z-10 flex h-full min-h-[660px] flex-col justify-between p-10 xl:p-14">
            <Link href="/" aria-label={BRAND_NAME}>
              <BrandLogo light />
            </Link>

            <div className="max-w-lg">
              <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-white ring-1 ring-white/15">
                <span className="h-2 w-2 rounded-full bg-[#00bfe0]" />
                International Logistics
              </span>

              <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white xl:text-5xl">
                {t("Your operations, always on time.", "Vos opérations, toujours à l'heure.")}
              </h1>

              <p className="mt-5 max-w-md text-base leading-7 text-white/75">
                {t(
                  "Manage your shipments, tracking, deliveries and billing from one organized workspace.",
                  "Gérez vos expéditions, le suivi, les livraisons et la facturation depuis un seul espace.",
                )}
              </p>

              <div className="mt-9 space-y-3">
                {features.map(({ icon: Icon, title, subtitle }, index) => (
                  <div
                    key={title}
                    className="flex items-center gap-4 rounded-full bg-white/[0.08] py-2 pl-2 pr-6 ring-1 ring-white/10 backdrop-blur-md"
                  >
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: accents[index % accents.length] }}
                    >
                      <Icon size={19} strokeWidth={1.8} />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-white">{title}</p>
                      <p className="text-xs text-white/65">{subtitle}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-sm text-white/60">
              © {new Date().getFullYear()} {BRAND_NAME}. {t("All rights reserved.", "Tous droits réservés.")}
            </p>
          </div>
        </section>

        {/* RIGHT — LOGIN FORM */}
        <section className="mx-auto w-full max-w-md lg:max-w-[460px]">
          <div className="mb-8 text-center">
            <Link href="/" aria-label={BRAND_NAME} className="mb-6 inline-flex lg:hidden">
              <BrandLogo />
            </Link>

            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#e5007d]">
              {t("Welcome back", "Bon retour")}
            </p>

            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0a1a44] sm:text-4xl">
              {t("Sign in to your account", "Connectez-vous à votre compte")}
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              {t(
                "Enter your credentials to access your dashboard.",
                "Saisissez vos identifiants pour accéder à votre tableau de bord.",
              )}
            </p>
          </div>

          <div className="overflow-hidden rounded-[36px] bg-white shadow-[0_25px_70px_rgba(10,26,68,0.12)] ring-1 ring-[#0a1a44]/5">
            <div className="h-1.5 bg-gradient-to-r from-[#fbb417] via-[#e5007d] to-[#00bfe0]" />

            <div className="p-6 sm:p-8">
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* EMAIL */}
                <div>
                  <label htmlFor="email" className={labelClass}>
                    {t("Email address", "Adresse e-mail")}
                  </label>

                  <div className="relative">
                    <Mail
                      size={18}
                      className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="you@example.com"
                      autoComplete="email"
                      disabled={isSubmitting}
                      required
                      className={`${inputClass} pr-5`}
                    />
                  </div>
                </div>

                {/* PASSWORD */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="ml-4 block text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0a1a44]/70"
                    >
                      {t("Password", "Mot de passe")}
                    </label>

                    <Link
                      href="/forgot-password"
                      className="mr-2 text-xs font-bold text-[#e5007d] transition hover:underline"
                    >
                      {t("Forgot password?", "Mot de passe oublié ?")}
                    </Link>
                  </div>

                  <div className="relative">
                    <Lock
                      size={18}
                      className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder={t("Enter your password", "Saisissez votre mot de passe")}
                      autoComplete="current-password"
                      disabled={isSubmitting}
                      required
                      className={`${inputClass} pr-14`}
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      disabled={isSubmitting}
                      className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-[#e5007d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5007d] disabled:opacity-50"
                      aria-label={
                        showPassword
                          ? t("Hide password", "Masquer le mot de passe")
                          : t("Show password", "Afficher le mot de passe")
                      }
                    >
                      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>

                {/* SUBMIT */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="group flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#e5007d] px-4 text-sm font-extrabold uppercase tracking-wide text-white shadow-[0_12px_30px_rgba(229,0,125,0.35)] transition hover:-translate-y-0.5 hover:bg-[#ff1a8f] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#e5007d]/30 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      {t("Signing in...", "Connexion en cours...")}
                    </>
                  ) : (
                    <>
                      {t("Login to Dashboard", "Accéder au tableau de bord")}
                      <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 flex items-start gap-3 rounded-[24px] bg-[#f7f5fb] p-4">
                <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#00bfe0]" />
                <p className="text-xs leading-5 text-slate-500">
                  {t(
                    "Your account is protected. Sign in only from a trusted device.",
                    "Votre compte est protégé. Connectez-vous uniquement depuis un appareil de confiance.",
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* BACK TO HOME */}
          <div className="mt-6 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-slate-500 transition hover:bg-white hover:text-[#e5007d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5007d]"
            >
              <ArrowLeft size={17} />
              {t("Back to Home", "Retour à l'accueil")}
            </Link>
          </div>

          <p className="mt-4 text-center text-xs text-slate-400 lg:hidden">
            © {new Date().getFullYear()} {BRAND_NAME}
          </p>
        </section>
      </div>
    </div>
  );
};

export default LoginForm;
