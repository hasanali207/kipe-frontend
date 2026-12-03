"use client";

import { useSection, useWebsite } from "@/components/website/WebsiteProvider";
import { ArrowRight, Check, Globe2, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useLang } from "./LanguageProvider";
import { Eyebrow, Highlight, TriBar } from "./parts";

// Dashboard → Website → Home → About (home page)
export default function About() {
  const { t } = useLang();
  const { settings } = useWebsite();
  const section = useSection("home.about");

  if (section.hidden) return null;

  const points = section
    .items([
      { title: t("Ocean shipping, FCL & LCL", "Transport maritime, FCL & LCL") },
      { title: t("Air freight, direct & consolidated", "Fret aérien, direct & groupé") },
      { title: t("Trucking and customs clearance", "Camionnage et dédouanement") },
      { title: t("Warehousing in Guinea's main ports", "Entreposage dans les grands ports de Guinée") },
      { title: t("Logistics for natural resources", "Logistique des ressources naturelles") },
      { title: t("Central purchasing worldwide", "Centrale d'achat mondiale") },
    ])
    .filter((point) => point.title);

  const image = section.text("imageUrl", "/images/kipe/hub.svg");

  return (
    <section className="relative overflow-hidden bg-white px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
      <div className="relative mx-auto grid max-w-[1400px] items-center gap-14 lg:grid-cols-2 lg:gap-20">
        {/* Image */}
        <div className="group relative mx-auto w-full max-w-2xl lg:mx-0">
          <div className="absolute -left-6 -top-6 h-40 w-40 rounded-full bg-[#fbb417]/25 blur-2xl" />
          <div className="absolute -bottom-8 -right-6 h-48 w-48 rounded-full bg-[#00bfe0]/25 blur-2xl" />

          <div className="relative aspect-[4/3] overflow-hidden rounded-[40px] rounded-tl-[140px] bg-[#0a1a44] shadow-[0_30px_80px_rgba(10,26,68,0.25)]">
            {image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image}
                alt={t("Warehouse and logistics operations", "Entrepôt et opérations logistiques")}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105"
              />
            )}
            <div className="absolute inset-x-0 bottom-0">
              <TriBar className="h-1.5" />
            </div>
          </div>

          <div className="absolute bottom-6 left-6 right-6 flex items-center gap-3 rounded-full bg-white py-2.5 pl-2.5 pr-6 shadow-xl sm:right-auto">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e5007d] text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#0a1a44]">
                {t("Your logistics partner", "Votre partenaire logistique")}
              </p>
              <p className="text-xs text-slate-500">
                {t("From the factory to your door", "De l'usine jusqu'à votre porte")}
              </p>
            </div>
          </div>

          <div className="absolute -right-2 top-10 flex items-center gap-3 rounded-full bg-[#0a1a44] py-2 pl-2 pr-5 shadow-xl sm:-right-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#00bfe0] text-white">
              <Globe2 size={19} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-white">China · EU · USA</p>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">→ Guinée</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-2xl">
          <Eyebrow>{section.text("subtitle", t("About KIPE O-TIME", "À propos de KIPE O-TIME"))}</Eyebrow>

          <h2 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-[#0a1a44] sm:text-5xl">
            <Highlight
              text={section.text(
                "title",
                t(
                  "International logistics, *always on time*",
                  "La logistique internationale, *toujours à l'heure*",
                ),
              )}
            />
          </h2>

          <p className="mt-6 text-base leading-8 text-slate-600">
            {section.text(
              "body",
              t(
                "KIPE O-TIME International Logistics is based in Conakry, Guinea. We import and export worldwide, work with major shipping lines and leading airlines, and run our own warehouses in Guinea's main ports.",
                "KIPE O-TIME International Logistics est basée à Conakry, en Guinée. Nous importons et exportons dans le monde entier, travaillons avec les grandes compagnies maritimes et aériennes, et disposons de nos propres entrepôts dans les principaux ports de Guinée.",
              ),
            )}
          </p>

          {points.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-2.5">
              {points.map((point, index) => (
                <li
                  key={`${point.title}-${index}`}
                  className="inline-flex items-center gap-2 rounded-full bg-[#f7f5fb] py-2 pl-2 pr-4 text-sm font-bold text-[#0a1a44] ring-1 ring-[#0a1a44]/5"
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: ["#fbb417", "#e5007d", "#00bfe0"][index % 3] }}
                  >
                    <Check size={13} strokeWidth={3} />
                  </span>
                  {point.title}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-9 flex flex-wrap items-center gap-5">
            <Link
              href={section.text("buttonUrl", "/about")}
              className="inline-flex items-center gap-2 rounded-full bg-[#0a1a44] px-7 py-4 text-sm font-extrabold uppercase tracking-wide text-white transition duration-300 hover:-translate-y-1 hover:bg-[#e5007d]"
            >
              {section.text("buttonText", t("Discover KIPE O-TIME", "Découvrir KIPE O-TIME"))}
              <ArrowRight size={16} />
            </Link>

            {settings.address && (
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-500">
                <MapPin size={17} className="shrink-0 text-[#e5007d]" />
                {settings.address}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
