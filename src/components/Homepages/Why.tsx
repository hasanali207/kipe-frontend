"use client";

import WebsiteIcon from "@/components/website/WebsiteIcon";
import { useSection } from "@/components/website/WebsiteProvider";
import { ShieldCheck } from "lucide-react";
import { useLang } from "./LanguageProvider";
import { Eyebrow, Highlight } from "./parts";

const ACCENTS = ["#fbb417", "#e5007d", "#00bfe0", "#0a1a44"];

// Dashboard → Website → Home → Our strengths
export default function Why() {
  const { t } = useLang();
  const section = useSection("home.strengths");

  const points = section
    .items([
      {
        icon: "Handshake",
        title: t("Carrier relationships", "Relations transporteurs"),
        text: t(
          "Good relationships with several carriers for ocean freight and booking.",
          "De bonnes relations avec plusieurs transporteurs pour le fret maritime et les réservations.",
        ),
      },
      {
        icon: "Users",
        title: t("Experienced team", "Équipe expérimentée"),
        text: t(
          "A team that assists with every aspect of imports and exports between partners and factories.",
          "Une équipe qui vous accompagne sur chaque aspect des imports/exports entre partenaires et usines.",
        ),
      },
      {
        icon: "Warehouse",
        title: t("Our own warehouses", "Nos propres entrepôts"),
        text: t(
          "Container unloading and warehousing at each major port.",
          "Dépotage de conteneurs et entreposage dans chaque grand port.",
        ),
      },
      {
        icon: "Award",
        title: t("Quality commitment", "Engagement qualité"),
        text: t(
          "The continuous commitment of everyone in our company, for your satisfaction.",
          "L'engagement continu de chacun dans notre entreprise, pour votre satisfaction.",
        ),
      },
    ])
    .filter((item) => item.title);

  if (section.hidden || !points.length) return null;

  return (
    <section className="relative isolate overflow-hidden bg-[#f7f5fb] px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
      <div className="pointer-events-none absolute -right-32 top-10 -z-10 h-80 w-80 rounded-full bg-[#e5007d]/10 blur-3xl" />

      <div className="mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-16">
        <div className="lg:sticky lg:top-28">
          <Eyebrow>{section.text("subtitle", t("Our strengths", "Nos atouts"))}</Eyebrow>

          <h2 className="max-w-xl text-4xl font-extrabold leading-[1.08] tracking-tight text-[#0a1a44] sm:text-5xl">
            <Highlight
              text={section.text(
                "title",
                t("Logistics that works *for your business*", "Une logistique qui travaille *pour vos affaires*"),
              )}
            />
          </h2>

          <p className="mt-6 max-w-lg text-base leading-8 text-slate-600">
            {section.text(
              "body",
              t(
                "The quality of our products and services is the result of the continuous commitment of everyone in our company.",
                "La qualité de nos produits et services est le fruit de l'engagement continu de chacun dans notre entreprise.",
              ),
            )}
          </p>

          <div className="mt-8 inline-flex items-center gap-3 rounded-full bg-white py-2 pl-2 pr-5 text-sm font-bold text-[#0a1a44] shadow-sm ring-1 ring-[#0a1a44]/5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0a1a44] text-white">
              <ShieldCheck className="h-5 w-5" />
            </span>
            {t("A partner you can count on", "Un partenaire sur qui compter")}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {points.map((item, index) => {
            const accent = ACCENTS[index % ACCENTS.length];

            return (
              <article
                key={`${item.title}-${index}`}
                className={`group relative overflow-hidden rounded-[28px] bg-white p-7 shadow-[0_10px_40px_rgba(10,26,68,0.06)] ring-1 ring-[#0a1a44]/5 transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_25px_60px_rgba(10,26,68,0.14)] ${
                  index % 2 === 1 ? "sm:translate-y-8" : ""
                }`}
              >
                <span className="absolute left-0 top-7 h-12 w-1.5 rounded-r-full" style={{ backgroundColor: accent }} />

                <div className="mb-7 flex items-center justify-between">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: accent }}
                  >
                    <WebsiteIcon name={item.icon} className="h-6 w-6" strokeWidth={1.8} />
                  </div>
                  <span className="rounded-full bg-[#f7f5fb] px-3 py-1 text-xs font-extrabold text-[#0a1a44]/40">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <h3 className="text-xl font-extrabold text-[#0a1a44]">{item.title}</h3>
                {item.text && <p className="mt-3 text-sm leading-7 text-slate-500">{item.text}</p>}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
