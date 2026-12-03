"use client";

import WebsiteIcon from "@/components/website/WebsiteIcon";
import { useSection } from "@/components/website/WebsiteProvider";
import { ArrowRight, PackageSearch } from "lucide-react";
import Link from "next/link";
import { useLang } from "./LanguageProvider";
import { Eyebrow, Highlight, PillShapes } from "./parts";

const ACCENTS = ["#fbb417", "#e5007d", "#00bfe0", "#0a1a44", "#fbb417"];

// Dashboard → Website → Home → How it works  (shown as a status timeline)
export default function Process() {
  const { t } = useLang();
  const section = useSection("home.process");

  const steps = section
    .items([
      {
        icon: "ClipboardList",
        title: t("Tell us what you need", "Décrivez votre besoin"),
        text: t("Goods, origin, destination and date.", "Marchandises, origine, destination et date."),
      },
      {
        icon: "FileText",
        title: t("Get your quote", "Recevez votre cotation"),
        text: t("Contract rates and the right mode.", "Tarifs contractuels et le mode adapté."),
      },
      {
        icon: "Ship",
        title: t("We ship and clear", "Nous expédions et dédouanons"),
        text: t("Booking, trucking and customs handled.", "Réservation, camionnage et douane pris en charge."),
      },
      {
        icon: "PackageCheck",
        title: t("Delivered on time", "Livré à l'heure"),
        text: t("Follow your shipment online until it arrives.", "Suivez votre expédition en ligne jusqu'à son arrivée."),
      },
    ])
    .filter((item) => item.title);

  if (section.hidden || !steps.length) return null;

  const columns =
    steps.length >= 5
      ? "lg:grid-cols-5"
      : steps.length === 4
        ? "lg:grid-cols-4"
        : steps.length === 3
          ? "lg:grid-cols-3"
          : "lg:grid-cols-2";

  return (
    <section className="relative isolate overflow-hidden bg-white px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
      <div className="mx-auto max-w-[1400px]">
        <div className="mx-auto mb-14 max-w-2xl text-center sm:mb-16">
          <Eyebrow center>{section.text("subtitle", t("How it works", "Comment ça marche"))}</Eyebrow>

          <h2 className="text-4xl font-extrabold tracking-tight text-[#0a1a44] sm:text-5xl">
            <Highlight
              text={section.text(
                "title",
                t("Shipping with KIPE O-TIME is *simple*", "Expédier avec KIPE O-TIME, c'est *simple*"),
              )}
            />
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-base leading-8 text-slate-600">
            {section.text(
              "body",
              t(
                "From your first request to delivery, four clear steps.",
                "De votre première demande à la livraison, quatre étapes claires.",
              ),
            )}
          </p>
        </div>

        <ol className={`relative grid grid-cols-1 gap-5 sm:grid-cols-2 ${columns}`}>
          <div className="pointer-events-none absolute left-[6%] right-[6%] top-8 hidden h-1.5 rounded-full bg-gradient-to-r from-[#fbb417] via-[#e5007d] to-[#00bfe0] opacity-30 lg:block" />

          {steps.map((step, index) => {
            const accent = ACCENTS[index % ACCENTS.length];

            return (
              <li key={`${step.title}-${index}`} className="group relative flex flex-col items-center text-center">
                <div
                  className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg ring-8 ring-white transition-transform duration-500 group-hover:scale-110"
                  style={{ backgroundColor: accent }}
                >
                  <WebsiteIcon name={step.icon} className="h-7 w-7" strokeWidth={1.8} />
                </div>

                <div className="mt-5 w-full flex-1 rounded-[28px] bg-[#f7f5fb] p-6 ring-1 ring-[#0a1a44]/5 transition-all duration-500 group-hover:-translate-y-1 group-hover:bg-white group-hover:shadow-[0_20px_50px_rgba(10,26,68,0.12)]">
                  <span className="inline-flex rounded-full bg-white px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#0a1a44]/50 ring-1 ring-[#0a1a44]/5">
                    {t("Step", "Étape")} {index + 1}
                  </span>
                  <h3 className="mt-3 text-lg font-extrabold leading-7 text-[#0a1a44]">{step.title}</h3>
                  {step.text && <p className="mt-2 text-sm leading-7 text-slate-500">{step.text}</p>}
                </div>
              </li>
            );
          })}
        </ol>

        <div className="relative isolate mt-14 flex flex-col items-center justify-between gap-6 overflow-hidden rounded-full bg-[#0a1a44] px-8 py-8 text-center max-lg:rounded-[32px] sm:px-12 lg:flex-row lg:text-left">
          <PillShapes className="-right-10 -top-20 -z-10 h-64 w-64 opacity-30 blur-sm" />

          <div className="relative">
            <h3 className="text-2xl font-extrabold text-white">{t("Ready to get started?", "Prêt à commencer ?")}</h3>
            <p className="mt-1 text-sm leading-6 text-white/70">
              {t(
                "Tell us about your shipment and ask for a quote.",
                "Parlez-nous de votre expédition et demandez une cotation.",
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
      </div>
    </section>
  );
}
