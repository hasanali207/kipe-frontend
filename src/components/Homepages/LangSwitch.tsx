"use client";

import { useLang } from "./LanguageProvider";

// FR / EN pill. `dark` = for navy or photo backgrounds.
export default function LangSwitch({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useLang();

  return (
    <div
      role="group"
      aria-label="Language / Langue"
      className={`inline-flex items-center gap-0.5 rounded-full p-1 ${
        dark ? "bg-white/10 ring-1 ring-white/15" : "bg-[#f7f5fb] ring-1 ring-[#0a1a44]/10"
      }`}
    >
      {(["fr", "en"] as const).map((code) => {
        const active = lang === code;

        return (
          <button
            key={code}
            type="button"
            aria-pressed={active}
            onClick={() => setLang(code)}
            className={`h-7 min-w-9 rounded-full px-2.5 text-[11px] font-extrabold uppercase transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5007d] ${
              active
                ? "bg-[#e5007d] text-white shadow-sm"
                : dark
                  ? "text-white/70 hover:text-white"
                  : "text-[#0a1a44]/60 hover:text-[#0a1a44]"
            }`}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}
