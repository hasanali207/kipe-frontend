"use client";

import { useWebsite } from "@/components/website/WebsiteProvider";
import { Megaphone, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

// Dashboard → Website → All pages → Announcement bar (off by default)
export default function AnnouncementBar() {
  const { section } = useWebsite();
  const bar = section("global.announcement");

  const storageKey = bar?.title ? `announcement:${bar.title}` : "";
  const [closed, setClosed] = useState(true);

  useEffect(() => {
    if (!storageKey) return;
    try {
      setClosed(sessionStorage.getItem(storageKey) === "closed");
    } catch {
      setClosed(false);
    }
  }, [storageKey]);

  if (!bar?.title || closed) return null;

  const close = () => {
    setClosed(true);
    try {
      sessionStorage.setItem(storageKey, "closed");
    } catch {
      // private mode: just hide it for now
    }
  };

  return (
    <div className="relative z-50 bg-gradient-to-r from-[#fbb417] via-[#e5007d] to-[#00bfe0] text-white">
      <div className="mx-auto flex max-w-[1400px] items-center justify-center gap-3 px-10 py-2 text-center text-xs font-bold sm:text-sm">
        <Megaphone size={15} className="hidden shrink-0 sm:block" />
        <span className="drop-shadow-sm">{bar.title}</span>
        {bar.buttonText && bar.buttonUrl && (
          <Link
            href={bar.buttonUrl}
            className="shrink-0 rounded-full bg-[#0a1a44] px-3 py-0.5 text-xs font-extrabold transition hover:bg-[#0a1a44]/80"
          >
            {bar.buttonText}
          </Link>
        )}
      </div>

      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full transition hover:bg-white/20"
      >
        <X size={14} />
      </button>
    </div>
  );
}
