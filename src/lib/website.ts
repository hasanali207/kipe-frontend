// =====================================================================
// Website content from the dashboard (Dashboard → Website).
// Server side: getWebsite() — cached 5 minutes, refreshed at once when the
// backend calls /api/revalidate-website after an edit.
// Client side: useWebsite() / useSection() in components/website/WebsiteProvider.tsx
// =====================================================================

export type WebsiteLocale = "FR" | "EN";

export type SectionItem = {
  icon?: string;
  title?: string;
  text?: string;
  value?: string;
  imageUrl?: string;
  url?: string;
};

export type Section = {
  title?: string | null;
  subtitle?: string | null;
  body?: string | null;
  imageUrl?: string | null;
  buttonText?: string | null;
  buttonUrl?: string | null;
  items?: SectionItem[] | null;
  isVisible: boolean;
};

export type WebsiteSettings = {
  companyName: string;
  logoUrl: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  website: string | null;
  logoDarkUrl: string | null;
  faviconUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  whatsapp: string | null;
  businessHours: string | null;
  mapEmbedUrl: string | null;
  socialLinks: Record<string, string | null>;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  ogImageUrl: string | null;
  googleAnalyticsId: string | null;
};

export type WebsiteData = {
  locale: WebsiteLocale;
  availableLocales: string[];
  settings: WebsiteSettings;
  sections: Record<string, Section>;
  /** false when the API could not be reached: components use their built-in text */
  live: boolean;
};

export const LOCALE_COOKIE = "site_locale";

// Used when the API is down (build time, maintenance). Components keep their own text.
export const FALLBACK_SETTINGS: WebsiteSettings = {
  companyName: "COTEX Cameroun",
  logoUrl: null,
  email: "contact@cotex-cm.com",
  phone: "+237 696 658 157",
  address: "616 Rue des écoles, Akwa-Douala (Carrefour Idéal), Cameroun",
  website: "https://cotex-cm.com",
  logoDarkUrl: null,
  faviconUrl: null,
  primaryColor: "#2384c6",
  secondaryColor: "#1e4774",
  whatsapp: "+237 620 134 333",
  businessHours: "Lun - Sam : 9:00 - 17:00",
  mapEmbedUrl: null,
  socialLinks: {},
  metaTitle: "COTEX Cameroun | Integrated Logistics Business",
  metaDescription:
    "COTEX Cameroun : air cargo, groupage maritime, transport routier, transit-douane, logistique et centrale d'achat entre l'Afrique et l'Inde.",
  metaKeywords: null,
  ogImageUrl: null,
  googleAnalyticsId: null,
};

export const fallbackWebsite = (locale: WebsiteLocale = "FR"): WebsiteData => ({
  locale,
  availableLocales: ["FR", "EN"],
  settings: FALLBACK_SETTINGS,
  sections: {},
  live: false,
});

const toLocale = (value?: string | null): WebsiteLocale =>
  value?.toUpperCase().startsWith("EN") ? "EN" : "FR";

// Cookie first, then the browser language, else French
const requestLocale = async (): Promise<WebsiteLocale> => {
  try {
    const { cookies, headers } = await import("next/headers");
    const cookieStore = await cookies();
    const saved = cookieStore.get(LOCALE_COOKIE)?.value;
    if (saved) return toLocale(saved);

    const accept = (await headers()).get("accept-language") ?? "";
    return accept.toLowerCase().startsWith("en") ? "EN" : "FR";
  } catch {
    return "FR";
  }
};

/** Server only. Never throws: falls back to built-in content. */
export async function getWebsite(
  locale?: WebsiteLocale | string,
): Promise<WebsiteData> {
  const lang = locale ? toLocale(locale) : await requestLocale();
  const base = (process.env.NEXT_PUBLIC_BASE_API || "").replace(/\/$/, "");

  if (!base) return fallbackWebsite(lang);

  try {
    const res = await fetch(`${base}/api/v1/website?locale=${lang}`, {
      next: { revalidate: 300, tags: ["website"] },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) return fallbackWebsite(lang);

    const json = await res.json();
    const data = json?.data;

    if (!data?.settings) return fallbackWebsite(lang);

    return {
      locale: toLocale(data.locale ?? lang),
      availableLocales: Array.isArray(data.availableLocales)
        ? data.availableLocales
        : ["FR", "EN"],
      settings: {
        ...FALLBACK_SETTINGS,
        ...data.settings,
        socialLinks: data.settings.socialLinks ?? {},
      },
      sections: data.sections ?? {},
      live: true,
    };
  } catch {
    return fallbackWebsite(lang);
  }
}

// ---------------------------------------------------------------------
// small helpers shared by the public pages
// ---------------------------------------------------------------------

/** "+237 696 658 157" -> "tel:+237696658157" */
export const telLink = (phone?: string | null) =>
  phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : undefined;

/** "+237 620 134 333" -> "https://wa.me/237620134333" */
export const whatsappLink = (phone?: string | null, text?: string) => {
  const digits = phone?.replace(/\D/g, "");
  if (!digits) return undefined;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
};

/** "https://..." stays, "www.x.com" -> "https://www.x.com" */
export const externalUrl = (value?: string | null) =>
  value
    ? /^https?:\/\//i.test(value)
      ? value
      : `https://${value}`
    : undefined;
