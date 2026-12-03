"use client";

// Makes the website content available to every component under the public layout:
//   const { settings } = useWebsite();
//   const about = useSection("home.about");
//   if (about.hidden) return null;            // turned off in the dashboard
//   about.text("title", t("Default", "Défaut"))  // dashboard text, else built-in
import {
  FALLBACK_SETTINGS,
  fallbackWebsite,
  type Section,
  type SectionItem,
  type WebsiteData,
} from "@/lib/website";
import { createContext, useContext, useMemo } from "react";

type ContextValue = WebsiteData & {
  /** null when hidden in the dashboard or not sent by the API */
  section: (key: string) => Section | null;
};

const WebsiteContext = createContext<ContextValue | null>(null);

export function WebsiteProvider({
  data,
  children,
}: {
  data: WebsiteData;
  children: React.ReactNode;
}) {
  const value = useMemo<ContextValue>(
    () => ({
      ...data,
      section: (key: string) => {
        const found = data.sections?.[key];
        return found && found.isVisible ? found : null;
      },
    }),
    [data],
  );

  return (
    <WebsiteContext.Provider value={value}>{children}</WebsiteContext.Provider>
  );
}

/** Works outside the provider too (dashboard, login): returns the built-in content. */
export function useWebsite(): ContextValue {
  const value = useContext(WebsiteContext);

  if (value) return value;

  const fallback = fallbackWebsite();
  return { ...fallback, settings: FALLBACK_SETTINGS, section: () => null };
}

type TextField =
  "title" | "subtitle" | "body" | "imageUrl" | "buttonText" | "buttonUrl";

/**
 * One section with safe fallbacks:
 *   hidden   true when the section is switched off in the dashboard
 *   text()   dashboard value, else the fallback you pass
 *   items()  dashboard list, else the fallback list
 */
export function useSection(key: string) {
  const { sections, live } = useWebsite();
  const raw = sections?.[key];

  return useMemo(() => {
    const hidden = live && raw ? raw.isVisible === false : false;

    return {
      hidden,
      raw: raw ?? null,
      text: (field: TextField, fallback = "") => {
        const value = raw?.[field];
        return typeof value === "string" && value.trim() ? value : fallback;
      },
      items: (fallback: SectionItem[] = []) =>
        Array.isArray(raw?.items) && raw.items.length ? raw.items : fallback,
    };
  }, [raw, live]);
}
