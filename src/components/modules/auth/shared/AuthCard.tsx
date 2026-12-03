"use client";

import LangSwitch from "@/components/Homepages/LangSwitch";
import BrandLogo from "@/components/shared/BrandLogo";
import Link from "next/link";
import type { ReactNode } from "react";

// Small centred card used by forgot-password / reset-password.
export default function AuthCard({
  icon,
  title,
  subtitle,
  children,
  tone = "brand",
}: {
  icon: ReactNode;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  tone?: "brand" | "success";
}) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f7f5fb] px-4 py-8">
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[#e5007d]/10 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-[#00bfe0]/10 blur-[100px]" />

      <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md flex-col">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Accueil">
            <BrandLogo size="sm" />
          </Link>
          <LangSwitch />
        </div>

        <div className="my-auto py-10">
          <div className="overflow-hidden rounded-[36px] bg-white shadow-[0_25px_70px_rgba(10,26,68,0.12)] ring-1 ring-[#0a1a44]/5">
            <div className="h-1.5 bg-gradient-to-r from-[#fbb417] via-[#e5007d] to-[#00bfe0]" />
            <div className="p-7 sm:p-9">
            <div
              className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full ${
                tone === "success"
                  ? "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100"
                  : "bg-[#0a1a44] text-white shadow-lg shadow-[#0a1a44]/25"
              }`}
            >
              {icon}
            </div>
            <h1 className="text-center text-2xl font-extrabold tracking-tight text-[#0a1a44]">
              {title}
            </h1>
            {subtitle && (
              <p className="mx-auto mt-2 max-w-sm text-center text-sm leading-6 text-slate-500">
                {subtitle}
              </p>
            )}
            <div className="mt-7">{children}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
