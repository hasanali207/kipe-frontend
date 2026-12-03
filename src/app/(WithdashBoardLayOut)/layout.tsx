"use client";

import LangSwitch from "@/components/Homepages/LangSwitch";
import { useLang } from "@/components/Homepages/LanguageProvider";
import Sidebar from "@/components/SideBar";
import { clearSessionCookies } from "@/lib/clearSession";
import { clearOfflineUserData } from "@/lib/offline/clear";
import { listOutbox, onOutboxChange } from "@/lib/offline/outbox";
import { logout, selectCurrentUser } from "@/Redux/Features/Auth/authSlice";
import {
  ChevronDown,
  ChevronRight,
  CloudUpload,
  ExternalLink,
  Home,
  KeyRound,
  Loader2,
  LogOut,
  Menu,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { canOpen, homeFor, isKnownRole, roleLabel } from "./roleAccess";

// ==========================================================
// PAGE TITLE FROM THE URL
// /dashboard/admin/customers/new  ->  "Customers"
// ==========================================================

const SECTION_LABELS: Record<string, [en: string, fr: string]> = {
  dashboard: ["Dashboard", "Tableau de bord"],
  branches: ["Branches", "Agences"],
  customers: ["Customers", "Clients"],
  shipments: ["Shipments", "Expéditions"],
  packages: ["Packages", "Colis"],
  deliveries: ["Deliveries", "Livraisons"],
  transfers: ["Transfers", "Transferts"],
  "branch-transfers": ["Transfers", "Transferts"],
  "tracking-events": ["Tracking Events", "Événements de suivi"],
  scan: ["Scan", "Scan"],
  charges: ["Charges", "Frais"],
  invoices: ["Invoices", "Factures"],
  payments: ["Payments", "Paiements"],
  billing: ["Billing", "Facturation"],
  notifications: ["Notifications", "Notifications"],
  templates: ["Templates", "Modèles"],
  "service-types": ["Service Types", "Types de service"],
  "warehouse-locations": ["Warehouse", "Entrepôt"],
  "status-settings": ["Status Settings", "Paramètres de statut"],
  "company-settings": ["Company Settings", "Paramètres de l'entreprise"],
  "audit-logs": ["Audit Log", "Journal d'audit"],
  quotes: ["Quote requests", "Demandes de cotation"],
  "account-requests": ["Account requests", "Demandes de compte"],
  website: ["Website", "Site web"],
  roles: ["Roles & access", "Rôles & accès"],
  sync: ["Waiting to sync", "En attente d'envoi"],
  settings: ["Settings", "Paramètres"],
  statuses: ["Shipment statuses", "Statuts"],
  company: ["Company settings", "Paramètres de l'entreprise"],
  "notification-templates": ["Message templates", "Modèles de messages"],
  users: ["Users", "Utilisateurs"],
  profile: ["Profile", "Profil"],
  reports: ["Reports", "Rapports"],
};

const ACTION_LABELS: Record<string, [en: string, fr: string]> = {
  new: ["New", "Nouveau"],
  create: ["New", "Nouveau"],
  add: ["New", "Nouveau"],
  edit: ["Edit", "Modifier"],
  update: ["Edit", "Modifier"],
};

const humanize = (value: string) =>
  value.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

// ==========================================================
// LAYOUT
// ==========================================================

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t, lang } = useLang();

  const [open, setOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [waiting, setWaiting] = useState(0);

  const dispatch = useDispatch();
  const router = useRouter();
  const pathname = usePathname() ?? "";

  const currentUser = useSelector(selectCurrentUser);
  const role = currentUser?.role;

  const menuRef = useRef<HTMLDivElement>(null);

  // not logged in / unknown role -> login; page not allowed for this role -> role's home page
  const allowed = isKnownRole(role) && canOpen(role, pathname);

  useEffect(() => {
    if (!currentUser) {
      router.replace("/login");
      return;
    }

    if (!isKnownRole(role)) {
      dispatch(logout());
      router.replace("/login");
      return;
    }

    if (!canOpen(role, pathname)) router.replace(homeFor(role));
  }, [currentUser, role, pathname, router, dispatch]);

  // close the mobile sidebar and the user menu when the page changes
  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  // the page behind the mobile sidebar must not scroll
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  // Escape / click outside closes the menus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };

    const onClick = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  // actions saved offline and not sent yet
  useEffect(() => {
    const refresh = () =>
      listOutbox().then((items) => setWaiting(items.length));
    void refresh();
    return onOutboxChange(() => void refresh());
  }, []);

  const handleLogout = async () => {
    await clearOfflineUserData();
    await clearSessionCookies();
    dispatch(logout());
    router.push("/login");
  };

  const roleText = role
    ? roleLabel(role, lang) || humanize(role.toLowerCase())
    : "";

  const displayName =
    currentUser?.name || currentUser?.email || t("User", "Utilisateur");

  const initials =
    displayName
      .split(/[\s@._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part: string) => part[0]?.toUpperCase())
      .join("") || "U";

  // header title + breadcrumb from the URL
  const segments = pathname.split("/").filter(Boolean);
  const section = [...segments].reverse().find((s) => SECTION_LABELS[s]);
  const action = [...segments].reverse().find((s) => ACTION_LABELS[s]);

  const sectionText = section
    ? t(...SECTION_LABELS[section])
    : t("Dashboard", "Tableau de bord");
  const actionText = action ? t(...ACTION_LABELS[action]) : null;
  const isHome = !section || section === "dashboard";

  return (
    <div className="flex h-screen overflow-hidden bg-[#F4F7FC]">
      {/* ==============================
          DESKTOP SIDEBAR
      ============================== */}
      <aside className="hidden shrink-0 md:block">
        {role && <Sidebar open={open} setOpen={setOpen} userRole={role} />}
      </aside>

      {/* ==============================
          MOBILE SIDEBAR (slides in)
      ============================== */}
      <div
        className={`fixed inset-0 z-40 bg-[#0f2a4a]/40 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      <div
        className={`fixed left-0 top-0 z-50 h-full shadow-2xl transition-transform duration-300 ease-out md:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {role && (
          <Sidebar
            open={true}
            setOpen={() => {}}
            userRole={role}
            onClose={() => setMobileOpen(false)}
          />
        )}
      </div>

      {/* ==============================
          RIGHT SIDE
      ============================== */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header
          className={`relative z-30 shrink-0 border-b bg-white/90 backdrop-blur-md transition-shadow duration-300 ${
            scrolled
              ? "border-transparent shadow-[0_6px_24px_rgba(15,40,80,0.08)]"
              : "border-slate-200/80"
          }`}
        >
          <div className="flex h-16 items-center gap-3 px-3 sm:px-5 lg:px-7">
            {/* Mobile menu */}
            <button
              type="button"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-[#1e4774] transition hover:bg-slate-50 md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label={t("Open menu", "Ouvrir le menu")}
              aria-expanded={mobileOpen}
            >
              <Menu size={20} />
            </button>

            {/* Title + breadcrumb */}
            <div className="min-w-0 flex-1">
              <nav
                aria-label="Breadcrumb"
                className="hidden items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 sm:flex"
              >
                <Home size={12} />
                <span>{t("Dashboard", "Tableau de bord")}</span>
                {!isHome && (
                  <>
                    <ChevronRight size={12} />
                    <span className={actionText ? "" : "text-[#2384c6]"}>
                      {sectionText}
                    </span>
                  </>
                )}
                {actionText && (
                  <>
                    <ChevronRight size={12} />
                    <span className="text-[#2384c6]">{actionText}</span>
                  </>
                )}
              </nav>

              <h1 className="truncate text-base font-bold tracking-tight text-[#123c68] sm:text-lg">
                {isHome
                  ? `${t("Welcome back", "Bon retour")}, ${displayName.split(" ")[0]}`
                  : actionText
                    ? `${actionText} · ${sectionText}`
                    : sectionText}
              </h1>
            </div>

            {/* Offline actions waiting */}
            {waiting > 0 && (
              <Link
                href="/dashboard/sync"
                title={t(
                  "Actions waiting to be sent",
                  "Actions en attente d'envoi",
                )}
                className="flex h-10 shrink-0 items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 text-xs font-bold text-amber-700 transition hover:bg-amber-100"
              >
                <CloudUpload size={15} />
                {waiting}
              </Link>
            )}

            {/* Language */}
            <LangSwitch />

            {/* Website link */}
            <Link
              href="/"
              target="_blank"
              className="hidden h-10 shrink-0 items-center gap-2 rounded-full border border-slate-200 px-4 text-xs font-semibold text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-[#2384c6] lg:inline-flex"
            >
              <ExternalLink size={14} />
              {t("Website", "Site web")}
            </Link>

            {/* User menu */}
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-1 transition hover:border-sky-200 hover:bg-sky-50/60 sm:pr-3"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#2384c6] to-[#20a9e8] text-xs font-bold text-white">
                  {initials}
                </span>

                <span className="hidden min-w-0 text-left sm:block">
                  <span className="block max-w-[150px] truncate text-sm font-bold leading-tight text-[#123c68]">
                    {displayName}
                  </span>
                  <span className="block max-w-[150px] truncate text-[11px] font-medium text-slate-500">
                    {roleText}
                  </span>
                </span>

                <ChevronDown
                  size={15}
                  className={`hidden text-slate-400 transition-transform sm:block ${menuOpen ? "rotate-180" : ""}`}
                />
              </button>

              <div
                role="menu"
                className={`absolute right-0 top-full mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_20px_50px_rgba(15,40,80,0.16)] transition-all duration-150 ${
                  menuOpen
                    ? "visible scale-100 opacity-100"
                    : "invisible scale-95 opacity-0"
                }`}
              >
                <div className="flex items-center gap-3 bg-gradient-to-r from-[#f3f8fc] to-white px-4 py-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2384c6] to-[#20a9e8] text-sm font-bold text-white">
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#123c68]">
                      {displayName}
                    </p>
                    {currentUser?.email && (
                      <p className="truncate text-xs text-slate-500">
                        {currentUser.email}
                      </p>
                    )}
                    {roleText && (
                      <span className="mt-1.5 inline-flex rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#2384c6]">
                        {roleText}
                      </span>
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-100 p-1.5">
                  <Link
                    href="/dashboard/profile"
                    role="menuitem"
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-[#2384c6]"
                  >
                    <UserRound size={16} />
                    {t("My profile", "Mon profil")}
                  </Link>

                  <Link
                    href="/dashboard/profile#security"
                    role="menuitem"
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-[#2384c6]"
                  >
                    <KeyRound size={16} />
                    {t("Change password", "Changer le mot de passe")}
                  </Link>

                  <Link
                    href="/"
                    target="_blank"
                    role="menuitem"
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-[#2384c6] lg:hidden"
                  >
                    <ExternalLink size={16} />
                    {t("Open website", "Ouvrir le site")}
                  </Link>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleLogout()}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut size={16} />
                    {t("Logout", "Déconnexion")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* page is not rendered at all for a role that may not open it */}
        <main
          className="flex-1 overflow-y-auto"
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 8)}
        >
          {allowed ? (
            children
          ) : (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center gap-3 text-sm font-medium text-slate-500">
              <Loader2 size={26} className="animate-spin text-[#2384c6]" />
              {t("Loading...", "Chargement...")}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
