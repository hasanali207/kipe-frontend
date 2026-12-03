"use client";

import { MENU, type MenuLink } from "@/components/dashboard/menu";
import { useLang } from "@/components/Homepages/LanguageProvider";
import { listOutbox, onOutboxChange } from "@/lib/offline/outbox";
import api from "@/lib/axios";
import {
  canSee,
  isKnownRole,
  type UserRole,
} from "@/app/(WithdashBoardLayOut)/roleAccess";
import {
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  X,
} from "lucide-react";
import { KipeMark } from "@/components/shared/BrandLogo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

interface SidebarProps {
  open: boolean;
  setOpen: (value: boolean) => void;
  onClose?: () => void;
  userRole?: UserRole | string;
}

type Badges = { quotes: number; accountRequests: number; outbox: number };

// Light sidebar: brand header, grouped links, live counters, collapse to icons.
export default function Sidebar({
  open,
  setOpen,
  onClose,
  userRole = "CUSTOMER",
}: SidebarProps) {
  const { t } = useLang();
  const pathname = usePathname() ?? "";

  const role: UserRole = isKnownRole(userRole) ? userRole : "CUSTOMER";
  const collapsed = !open && !onClose;

  const [badges, setBadges] = useState<Badges>({
    quotes: 0,
    accountRequests: 0,
    outbox: 0,
  });

  // only the links this role may open
  const groups = useMemo(
    () =>
      MENU.map((group) => ({
        ...group,
        links: group.links.filter((link) => canSee(role, link.section)),
      })).filter((group) => group.links.length > 0),
    [role],
  );

  // ---------- live counters ----------
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const next: Partial<Badges> = {};

      if (canSee(role, "quotes")) {
        try {
          const res = await api.get("/api/v1/quote-requests/stats");
          next.quotes = Number(res?.data?.data?.newCount ?? 0);
        } catch {
          // keep the old number
        }
      }

      if (canSee(role, "account-requests")) {
        try {
          const res = await api.get("/api/v1/account-requests", {
            params: { status: "PENDING", page: 1, limit: 1 },
          });
          next.accountRequests = Number(res?.data?.meta?.total ?? 0);
        } catch {
          // keep the old number
        }
      }

      if (!cancelled) setBadges((prev) => ({ ...prev, ...next }));
    };

    void load();
    const timer = window.setInterval(load, 2 * 60 * 1000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [role, pathname]);

  useEffect(() => {
    const refresh = () =>
      listOutbox().then((items) =>
        setBadges((prev) => ({ ...prev, outbox: items.length })),
      );

    void refresh();
    return onOutboxChange(() => void refresh());
  }, []);

  const isActive = (link: MenuLink) =>
    pathname === link.href || pathname.startsWith(`${link.href}/`);

  return (
    <aside
      className={`flex h-full flex-col border-r border-slate-200/80 bg-white transition-[width] duration-300 ${
        collapsed ? "w-[76px]" : "w-[272px]"
      }`}
    >
      {/* Brand */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-slate-100 ${
          collapsed ? "justify-center px-2" : "justify-between gap-2 px-4"
        }`}
      >
        <Link
          href="/dashboard"
          className="flex min-w-0 items-center gap-2.5"
          aria-label="KIPE O-TIME"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0a1a44] shadow-md shadow-[#0a1a44]/20">
            <KipeMark className="h-7 w-7" />
          </span>

          {!collapsed && (
            <span className="min-w-0">
              <span className="block text-base font-black uppercase leading-none tracking-tight text-[#0a1a44]">
                Kipe O-Time
              </span>
              <span className="mt-1 block truncate text-[9px] font-extrabold uppercase tracking-[1.4px] text-[#e5007d]">
                International Logistics
              </span>
            </span>
          )}
        </Link>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Close menu", "Fermer le menu")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Links */}
      <nav
        className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4"
        aria-label="Dashboard"
      >
        {groups.map((group, groupIndex) => (
          <div key={group.label[0]} className={groupIndex > 0 ? "mt-5" : ""}>
            {collapsed ? (
              groupIndex > 0 && (
                <div className="mx-auto mb-3 h-px w-8 bg-slate-100" />
              )
            ) : (
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                {t(...group.label)}
              </p>
            )}

            <ul className="space-y-0.5">
              {group.links.map((link) => {
                const Icon = link.icon;
                const active = isActive(link);
                const count = link.badge ? badges[link.badge] : 0;
                const label = t(...link.label);

                // the sync page is only useful while something is waiting
                if (link.badge === "outbox" && count === 0 && !active)
                  return null;

                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={onClose}
                      title={collapsed ? label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex h-10 items-center gap-3 rounded-xl text-[13px] font-semibold transition ${
                        collapsed ? "justify-center px-0" : "px-3"
                      } ${
                        active
                          ? "bg-[#0a1a44] text-white shadow-md shadow-[#0a1a44]/25"
                          : "text-slate-600 hover:bg-pink-50 hover:text-[#e5007d]"
                      }`}
                    >
                      <Icon
                        size={18}
                        className={`shrink-0 ${active ? "text-white" : "text-slate-400 group-hover:text-[#e5007d]"}`}
                      />

                      {!collapsed && (
                        <span className="flex-1 truncate">{label}</span>
                      )}

                      {count > 0 &&
                        (collapsed ? (
                          <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-[#00bfe0] ring-2 ring-white" />
                        ) : (
                          <span
                            className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold ${
                              active
                                ? "bg-white/25 text-white"
                                : link.badge === "outbox"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-[#00bfe0] text-white"
                            }`}
                          >
                            {count > 99 ? "99+" : count}
                          </span>
                        ))}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-slate-100 p-3">
        {!collapsed && (
          <Link
            href="/"
            target="_blank"
            className="mb-2 flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-[#e5007d]"
          >
            <ExternalLink size={17} className="text-slate-400" />
            {t("View website", "Voir le site")}
          </Link>
        )}

        {!onClose && (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-label={
              open
                ? t("Collapse menu", "Réduire le menu")
                : t("Expand menu", "Agrandir le menu")
            }
            className={`flex h-10 w-full items-center gap-3 rounded-xl text-[13px] font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-[#e5007d] ${
              collapsed ? "justify-center" : "px-3"
            }`}
          >
            {open ? <ChevronsLeft size={17} /> : <ChevronsRight size={17} />}
            {!collapsed && t("Collapse", "Réduire")}
          </button>
        )}
      </div>
    </aside>
  );
}
