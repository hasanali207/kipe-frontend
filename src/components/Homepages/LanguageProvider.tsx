"use client";

// One language setting for the whole site and dashboard: the "site_locale" cookie
// (FR or EN). The server reads it too (lib/website.ts), so pages and the Website
// content arrive in the right language from the first paint, with no flash.
//
//   const { t, lang, setLang } = useLang();
//   t("Track", "Suivre")          // English first, French second
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "fr" | "en";

export const LANG_COOKIE = "site_locale";

// French is the main language of KIPE O-TIME
export const DEFAULT_LANG: Lang = "fr";

type LanguageContextType = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** English + French text: t("Track", "Suivre") */
  t: (en: string, fr?: string) => string;
  /** Same as t(); kept for older components. */
  tr: (en: string, fr?: string) => string;
};

export const toLang = (value?: string | null): Lang =>
  value?.toLowerCase().startsWith("en") ? "en" : "fr";

const pick = (lang: Lang) => (en: string, fr?: string) =>
  lang === "fr" && fr ? fr : en;

const LanguageContext = createContext<LanguageContextType>({
  lang: DEFAULT_LANG,
  setLang: () => {},
  t: pick(DEFAULT_LANG),
  tr: pick(DEFAULT_LANG),
});

export function LanguageProvider({
  children,
  initialLang = DEFAULT_LANG,
}: {
  children: ReactNode;
  /** from the server (cookie / browser language), see app/layout.tsx */
  initialLang?: Lang | string;
}) {
  const router = useRouter();
  const [lang, setLangState] = useState<Lang>(toLang(initialLang));

  // server and client agree after a refresh
  useEffect(() => {
    setLangState(toLang(initialLang));
  }, [initialLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback(
    (next: Lang) => {
      const value = toLang(next);
      setLangState(value);
      document.cookie = `${LANG_COOKIE}=${value.toUpperCase()}; path=/; max-age=31536000; samesite=lax`;
      // reload server data (Website texts, metadata) in the new language
      router.refresh();
    },
    [router],
  );

  const value = useMemo<LanguageContextType>(() => {
    const translate = pick(lang);
    return { lang, setLang, t: translate, tr: translate };
  }, [lang, setLang]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}
