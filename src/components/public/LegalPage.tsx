"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import { RichText, TriBar, TriDots } from "@/components/Homepages/parts";
import { useSection, useWebsite } from "@/components/website/WebsiteProvider";

// Dashboard → Website → Legal → Privacy policy / Terms of service
export default function LegalPage({
  sectionKey,
}: {
  sectionKey: "legal.privacy" | "legal.terms";
}) {
  const { t } = useLang();
  const { settings } = useWebsite();
  const section = useSection(sectionKey);

  const fallbackTitle =
    sectionKey === "legal.privacy"
      ? t("Privacy policy", "Politique de confidentialité")
      : t("Terms of service", "Conditions d'utilisation");

  return (
    <section className="bg-[#f7f5fb] px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
      <article className="mx-auto max-w-3xl overflow-hidden rounded-[36px] bg-white shadow-[0_20px_60px_rgba(10,26,68,0.08)] ring-1 ring-[#0a1a44]/5">
        <TriBar className="h-1.5" />
        <div className="p-7 sm:p-12">
          <p className="inline-flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#0a1a44]/60">
            <TriDots />
            {settings.companyName || "KIPE O-TIME"}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0a1a44] sm:text-4xl">
            {section.text("title", fallbackTitle)}
          </h1>
          <div className="my-8 h-px bg-slate-100" />
          <RichText
            text={section.text("body", t("This page will be completed soon.", "Cette page sera bientôt complétée."))}
          />
          {settings.email && (
            <p className="mt-10 rounded-full bg-[#f7f5fb] px-6 py-4 text-sm text-slate-600">
              {t("Questions? Write to", "Une question ? Écrivez à")}{" "}
              <a href={`mailto:${settings.email}`} className="font-bold text-[#e5007d] hover:underline">
                {settings.email}
              </a>
            </p>
          )}
        </div>
      </article>
    </section>
  );
}
