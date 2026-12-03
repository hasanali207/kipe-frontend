"use client";

import {
  ROLES,
  ROLE_DESCRIPTION,
  canEditSection,
  canSee,
  roleLabel,
  type UserRole,
} from "@/app/(WithdashBoardLayOut)/roleAccess";
import { MENU } from "@/components/dashboard/menu";
import { useLang } from "@/components/Homepages/LanguageProvider";
import {
  PageHeader,
  cardClass,
  secondaryButton,
} from "@/components/shared/crud-ui";
import { Check, Eye, Minus, ShieldCheck, UserCog } from "lucide-react";
import Link from "next/link";
import { RoleBadge } from "./Allusers";

// Read-only overview: which role may see / change which part of the dashboard.
// The rules live in app/(WithdashBoardLayOut)/roleAccess.ts (pages) and
// modules/rbac/roles.ts on the backend (data).
export default function RolesMatrix() {
  const { t, lang } = useLang();

  // one row per section (Company settings and Statuses share "settings")
  const rows = MENU.flatMap((group) =>
    group.links
      .filter(
        (link, index, list) =>
          list.findIndex((other) => other.section === link.section) === index,
      )
      .map((link) => ({ group: group.label, link })),
  ).filter((row) => row.link.section !== "sync");

  const cell = (role: UserRole, section: string) => {
    if (!canSee(role, section)) {
      return (
        <span
          className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg bg-slate-50 text-slate-300"
          title={t("No access", "Pas d'accès")}
        >
          <Minus size={14} />
        </span>
      );
    }

    if (canEditSection(role, section)) {
      return (
        <span
          className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"
          title={t("Can view and change", "Voir et modifier")}
        >
          <Check size={15} strokeWidth={3} />
        </span>
      );
    }

    return (
      <span
        className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-600"
        title={t("Can view", "Voir seulement")}
      >
        <Eye size={14} />
      </span>
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          icon={<ShieldCheck size={15} />}
          eyebrow={t("Administration", "Administration")}
          title={t("Roles & access", "Rôles & accès")}
          subtitle={t(
            "What each role can open in the dashboard. Give every person the smallest role that lets them do their job.",
            "Ce que chaque rôle peut ouvrir dans le tableau de bord. Donnez à chacun le plus petit rôle qui lui permet de travailler.",
          )}
          actions={
            <Link href="/dashboard/users" className={secondaryButton}>
              <UserCog size={16} />
              {t("Manage users", "Gérer les utilisateurs")}
            </Link>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ROLES.map((role) => (
            <div
              key={role}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_24px_rgba(15,23,42,0.045)]"
            >
              <RoleBadge role={role} />
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {t(...ROLE_DESCRIPTION[role])}
              </p>
            </div>
          ))}
        </div>

        <div className={cardClass}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
              {t("Access by page", "Accès par page")}
            </h2>
            <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-1.5">
                <Check size={14} className="text-emerald-600" />{" "}
                {t("View and change", "Voir et modifier")}
              </span>
              <span className="flex items-center gap-1.5">
                <Eye size={14} className="text-sky-600" />{" "}
                {t("View only", "Voir seulement")}
              </span>
              <span className="flex items-center gap-1.5">
                <Minus size={14} className="text-slate-300" />{" "}
                {t("Hidden", "Masqué")}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Page", "Page")}
                  </th>
                  {ROLES.map((role) => (
                    <th
                      key={role}
                      className="whitespace-nowrap px-3 py-3.5 text-center"
                    >
                      {roleLabel(role, lang)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(({ group, link }, index) => {
                  const Icon = link.icon;
                  const firstOfGroup =
                    index === 0 || rows[index - 1].group !== group;

                  return (
                    <tr
                      key={link.section}
                      className="transition-colors hover:bg-blue-50/40"
                    >
                      <td className="px-4 py-3">
                        {firstOfGroup && (
                          <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {t(...group)}
                          </span>
                        )}
                        <span className="flex items-center gap-2 font-semibold text-slate-700">
                          <Icon size={16} className="text-slate-400" />
                          {link.section === "settings"
                            ? t("Settings", "Paramètres")
                            : t(...link.label)}
                        </span>
                      </td>
                      {ROLES.map((role) => (
                        <td key={role} className="px-3 py-3 text-center">
                          {cell(role, link.section)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            {t(
              "Branch staff and drivers only see the shipments of their own branch or their own deliveries. Owners alone can create or change owner accounts.",
              "Les agents et livreurs ne voient que les expéditions de leur agence ou leurs propres livraisons. Seuls les propriétaires peuvent créer ou modifier un compte propriétaire.",
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
