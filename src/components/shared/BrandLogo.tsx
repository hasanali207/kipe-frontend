"use client";

import { useWebsite } from "@/components/website/WebsiteProvider";

// Logo from Dashboard → Website → Brand (logoUrl / logoDarkUrl),
// else the drawn KIPE O-TIME logo (navy text on white, white text on navy).
// The full logo file is in /public/images/kipe/logo.png: upload it in the dashboard to use it instead.

/** The two overlapping pills of the KIPE O-TIME logo */
export function KipeMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="kipe-a" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#fbb417" />
          <stop offset="0.55" stopColor="#f59a1b" />
          <stop offset="0.56" stopColor="#e5007d" />
          <stop offset="1" stopColor="#e5007d" />
        </linearGradient>
        <linearGradient id="kipe-b" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#00a6d6" />
          <stop offset="1" stopColor="#1fe0f2" />
        </linearGradient>
      </defs>
      <rect x="-4" y="18" width="48" height="22" rx="11" transform="rotate(-45 20 29)" fill="url(#kipe-a)" />
      <rect x="14" y="20" width="48" height="22" rx="11" transform="rotate(-45 38 31)" fill="url(#kipe-b)" />
    </svg>
  );
}

export default function BrandLogo({
  light = false,
  size = "md",
}: {
  /** for blue / dark backgrounds */
  light?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const { settings } = useWebsite();
  const image = light ? settings.logoDarkUrl || settings.logoUrl : settings.logoUrl;

  const height = size === "lg" ? "h-14" : size === "sm" ? "h-9" : "h-11";

  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt={settings.companyName || "KIPE O-TIME"}
        className={`${height} w-auto object-contain ${light && !settings.logoDarkUrl ? "rounded-lg bg-white/95 p-1" : ""}`}
      />
    );
  }

  const mark = size === "lg" ? "h-12 w-12" : size === "sm" ? "h-9 w-9" : "h-11 w-11";
  const word = size === "lg" ? "text-[26px]" : size === "sm" ? "text-lg" : "text-[22px]";

  return (
    <span className="inline-flex items-center gap-2">
      <KipeMark className={mark} />
      <span>
        <span className={`block ${word} font-black uppercase leading-none tracking-tight ${light ? "text-white" : "text-[#0a1a44]"}`}>
          Kipe O-Time
        </span>
        <span className={`mt-1 block text-[8.5px] font-extrabold uppercase tracking-[0.16em] ${light ? "text-white/70" : "text-[#0a1a44]/70"}`}>
          International Logistics
        </span>
        <span className="mt-1 block h-[2px] w-full rounded-full bg-[#e5007d]" />
      </span>
    </span>
  );
}
