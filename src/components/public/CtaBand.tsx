"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import { PillShapes } from "@/components/Homepages/parts";
import { useSection } from "@/components/website/WebsiteProvider";
import { ArrowRight, PackageSearch } from "lucide-react";
import Link from "next/link";

// Dashboard → Website → About & Contact → Call to action band
export default function CtaBand() {
  const { t } = useLang();
  const section = useSection("cta.quote");

  if (section.hidden) return null;

  return (
    <section className="bg-white px-5 py-16 sm:px-8 lg:px-10">
      <div className="relative isolate mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-6 overflow-hidden rounded-full bg-[#0a1a44] px-8 py-9 text-center max-lg:rounded-[32px] sm:px-12 lg:flex-row lg:text-left">
        <PillShapes className="-right-10 -top-24 -z-10 h-72 w-72 opacity-30 blur-sm" />

        <div className="relative">
          <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
            {section.text("title", t("Ready to get started?", "Prêt à commencer ?"))}
          </h2>
          <p className="mt-2 text-sm leading-6 text-white/70 sm:text-base">
            {section.text(
              "subtitle",
              t(
                "Tell us about your shipment and ask for a quote.",
                "Parlez-nous de votre expédition et demandez une cotation.",
              ),
            )}
          </p>
        </div>

        <div className="relative flex flex-wrap justify-center gap-3">
          <Link
            href={section.text("buttonUrl", "/contact#quote")}
            className="inline-flex items-center gap-2 rounded-full bg-[#e5007d] px-7 py-4 text-sm font-extrabold uppercase tracking-wide text-white shadow-lg transition duration-300 hover:-translate-y-1"
          >
            {section.text("buttonText", t("Get a Quote", "Obtenez une Cotation"))}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/tracking"
            className="inline-flex items-center gap-2 rounded-full bg-white/10 px-7 py-4 text-sm font-extrabold uppercase tracking-wide text-white ring-1 ring-white/25 transition duration-300 hover:bg-white hover:text-[#0a1a44]"
          >
            <PackageSearch className="h-4 w-4" />
            {t("Track a Shipment", "Suivre une expédition")}
          </Link>
        </div>
      </div>
    </section>
  );
}
