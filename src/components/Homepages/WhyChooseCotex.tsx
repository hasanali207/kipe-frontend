"use client";

import WebsiteIcon from "@/components/website/WebsiteIcon";
import { useSection } from "@/components/website/WebsiteProvider";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useLang } from "./LanguageProvider";
import { Eyebrow, Highlight, LiveChip, TriBar } from "./parts";

// Dashboard → Website → Home → Why choose KIPE O-TIME (vision & mission)
// (file name kept so the existing page imports keep working)
export default function WhyChooseCotex() {
  const { t } = useLang();
  const section = useSection("home.vision");

  const blocks = section
    .items([
      {
        icon: "Target",
        title: t("Our Vision", "Notre Vision"),
        text: t(
          "To be the reference in international logistics for Guinea and West Africa, delivering on time, every time.",
          "Être la référence de la logistique internationale pour la Guinée et l'Afrique de l'Ouest, en livrant à l'heure, à chaque fois.",
        ),
      },
      {
        icon: "TrendingUp",
        title: t("Our Mission", "Notre Mission"),
        text: t(
          "To make it easier to access products from around the world, with reliable and cost-effective transport, all to guarantee your satisfaction.",
          "Faciliter l'accès aux produits du monde entier, avec un transport fiable et économique, pour garantir votre satisfaction.",
        ),
      },
    ])
    .filter((item) => item.title);

  if (section.hidden) return null;

  const image = section.text("imageUrl", "/images/kipe/network.svg");

  return (
    <section className="relative overflow-hidden bg-[#0a1a44]">
      <div className="grid lg:grid-cols-2">
        <div className="group relative min-h-[420px] overflow-hidden bg-[#071233] lg:min-h-[640px] lg:rounded-r-[120px]">
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt={t("Global logistics network", "Réseau logistique mondial")}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a1a44]/70 via-transparent to-transparent" />
          <div className="absolute bottom-8 left-8">
            <LiveChip className="bg-[#0a1a44]/70 backdrop-blur">
              {t("Network online", "Réseau en ligne")}
            </LiveChip>
          </div>
        </div>

        <div className="relative flex items-center px-6 py-16 sm:px-12 lg:px-16 xl:px-24">
          <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 rounded-full bg-[#e5007d]/20 blur-[100px]" />

          <div className="relative z-10 max-w-xl">
            <Eyebrow light>{section.text("subtitle", t("Why KIPE O-TIME", "Pourquoi KIPE O-TIME"))}</Eyebrow>

            <h2 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
              <Highlight
                text={section.text("title", t("Why Choose *KIPE O-TIME*", "Pourquoi Choisir *KIPE O-TIME*"))}
                className="whitespace-nowrap bg-gradient-to-r from-[#fbb417] via-[#ff4fa3] to-[#00bfe0] bg-clip-text text-transparent"
              />
            </h2>

            <p className="mt-6 text-base leading-8 text-white/70">
              {section.text(
                "body",
                t(
                  "Our flexibility allows us to work with enterprises of all sizes, with a range of storage and transport options in China and worldwide.",
                  "Notre flexibilité nous permet de travailler avec des entreprises de toutes tailles, avec une gamme d'options de stockage et de transport en Chine et dans le monde.",
                ),
              )}
            </p>

            <TriBar className="my-9 h-1 w-32 rounded-full" />

            <div className="grid gap-5 sm:grid-cols-2">
              {blocks.map((block, index) => (
                <div
                  key={`${block.title}-${index}`}
                  className="group rounded-[28px] bg-white/[0.06] p-6 ring-1 ring-white/10 transition-all duration-500 hover:-translate-y-1 hover:bg-white/[0.1]"
                >
                  <div
                    className="mb-4 flex h-12 w-12 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: index % 2 ? "#00bfe0" : "#e5007d" }}
                  >
                    <WebsiteIcon name={block.icon} size={22} />
                  </div>
                  <h3 className="text-lg font-extrabold text-white">{block.title}</h3>
                  {block.text && <p className="mt-3 text-sm leading-7 text-white/65">{block.text}</p>}
                </div>
              ))}
            </div>

            <Link
              href={section.text("buttonUrl", "/about")}
              className="mt-10 inline-flex items-center gap-3 rounded-full bg-[#fbb417] px-7 py-4 text-sm font-extrabold uppercase tracking-wide text-[#0a1a44] transition-all duration-300 hover:-translate-y-1 hover:bg-white"
            >
              {section.text("buttonText", t("Discover more", "En savoir plus"))}
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
