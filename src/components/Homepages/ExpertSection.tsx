"use client";

import WebsiteIcon from "@/components/website/WebsiteIcon";
import { useSection } from "@/components/website/WebsiteProvider";
import { ArrowUpRight, MoveRight, Plane, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useLang } from "./LanguageProvider";
import { Eyebrow, Highlight, TriBar } from "./parts";

const ACCENTS = ["#e5007d", "#00bfe0", "#fbb417"];

// Dashboard → Website → Home → Our expertise
export default function ExpertiseSection() {
  const { t } = useLang();
  const section = useSection("home.expertise");
  const [active, setActive] = useState(0);

  const features = section
    .items([
      {
        icon: "Headphones",
        title: t("Tailor-made service", "Service sur mesure"),
        value: t("A service built around your cargo", "Un service construit autour de votre fret"),
        text: t(
          "Every client and every shipment is different. We adapt routes, modes and storage to your needs.",
          "Chaque client et chaque envoi est différent. Nous adaptons itinéraires, modes et stockage à vos besoins.",
        ),
      },
      {
        icon: "Clock",
        title: t("Tracking & tracing", "Suivi & traçabilité"),
        value: t("Visibility at every stage", "Une visibilité à chaque étape"),
        text: t(
          "Follow your shipment from the factory to your door with clear status updates.",
          "Suivez votre envoi de l'usine jusqu'à votre porte avec des statuts clairs.",
        ),
      },
      {
        icon: "Factory",
        title: t("Natural resources logistics", "Logistique des ressources naturelles"),
        value: t("Equipment for mining and energy", "Équipements pour les mines et l'énergie"),
        text: t(
          "Transport, storage and management of the equipment essential for exploration, extraction and processing.",
          "Transport, stockage et gestion des équipements essentiels à l'exploration, l'extraction et la transformation.",
        ),
      },
    ])
    .filter((item) => item.title);

  if (section.hidden) return null;

  const current = features[Math.min(active, Math.max(features.length - 1, 0))];
  const image = section.text("imageUrl", "/images/kipe/port.svg");

  return (
    <section className="relative overflow-hidden bg-white py-20 sm:py-24 lg:py-28">
      <div className="relative mx-auto grid max-w-[1400px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:px-10">
        <div>
          <Eyebrow>{section.text("subtitle", t("Our Expertise", "Notre Expertise"))}</Eyebrow>

          <h2 className="max-w-xl text-4xl font-extrabold leading-[1.08] tracking-tight text-[#0a1a44] sm:text-5xl lg:text-[54px]">
            <Highlight text={section.text("title", t("Explore our *Expertise*", "Explorez notre *Savoir-Faire*"))} />
          </h2>

          <p className="mt-6 max-w-lg text-base leading-7 text-slate-600">
            {section.text(
              "body",
              t(
                "O-TIME handles all logistics, transport, storage and management, from China, the USA, France and the UK to Africa, the Americas, Asia and Europe.",
                "O-TIME gère toute la logistique, le transport, le stockage et la gestion, depuis la Chine, les États-Unis, la France et le Royaume-Uni vers l'Afrique, les Amériques, l'Asie et l'Europe.",
              ),
            )}
          </p>

          <div className="mt-10 space-y-3">
            {features.map((feature, index) => {
              const isActive = index === active;
              const accent = ACCENTS[index % ACCENTS.length];

              return (
                <button
                  key={`${feature.title}-${index}`}
                  type="button"
                  aria-pressed={isActive}
                  onMouseEnter={() => setActive(index)}
                  onFocus={() => setActive(index)}
                  onClick={() => setActive(index)}
                  className={`group relative flex w-full items-start gap-4 rounded-[28px] p-3 pr-5 text-left ring-1 transition-all duration-300 ${
                    isActive
                      ? "bg-[#0a1a44] ring-[#0a1a44]"
                      : "bg-[#f7f5fb] ring-[#0a1a44]/5 hover:bg-white hover:shadow-md"
                  }`}
                >
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white transition-all duration-300"
                    style={{ backgroundColor: isActive ? accent : "#0a1a44" }}
                  >
                    <WebsiteIcon name={feature.icon} size={22} strokeWidth={1.8} />
                  </div>

                  <div className="flex-1 pt-1">
                    <h3 className={`text-base font-extrabold transition ${isActive ? "text-white" : "text-[#0a1a44]"}`}>
                      {feature.title}
                    </h3>
                    {feature.text && (
                      <p
                        className={`mt-1 text-sm leading-6 transition-all duration-300 ${
                          isActive ? "max-h-28 text-white/70 opacity-100" : "max-h-0 overflow-hidden opacity-0"
                        }`}
                      >
                        {feature.text}
                      </p>
                    )}
                  </div>

                  <ArrowUpRight
                    size={20}
                    className={`mt-3 transition-all ${isActive ? "text-white opacity-100" : "-translate-x-2 text-slate-300 opacity-0"}`}
                  />
                </button>
              );
            })}
          </div>

          <Link
            href={section.text("buttonUrl", "/about")}
            className="mt-8 inline-flex items-center gap-3 text-sm font-extrabold uppercase tracking-wide text-[#e5007d] transition-all hover:gap-5"
          >
            {section.text("buttonText", t("Discover KIPE O-TIME", "Découvrir KIPE O-TIME"))}
            <MoveRight size={18} />
          </Link>
        </div>

        <div className="relative">
          <div className="relative overflow-hidden rounded-[40px] rounded-br-[140px] bg-[#0a1a44] shadow-[0_30px_80px_rgba(10,26,68,0.25)]">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image}
                alt={t("KIPE O-TIME ocean shipping", "Transport maritime KIPE O-TIME")}
                loading="lazy"
                className="h-[380px] w-full object-cover sm:h-[480px] lg:h-[560px]"
              />
            ) : (
              <div className="h-[380px] sm:h-[480px] lg:h-[560px]" />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#0a1a44]/85 via-transparent to-transparent" />

            <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 sm:pr-24">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#00bfe0]">KIPE O-TIME</p>
              <h3 key={active} className="mt-2 animate-[expIn_0.5s_ease-out] text-2xl font-extrabold text-white sm:text-3xl">
                {current?.value || current?.title}
              </h3>
              <TriBar className="mt-4 h-1 w-24 rounded-full" />
            </div>
          </div>

          <div className="absolute -left-4 top-8 flex items-center gap-3 rounded-full bg-white py-2 pl-2 pr-5 shadow-xl sm:-left-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#00bfe0] text-white">
              <Plane size={20} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#0a1a44]">{t("Global Solutions", "Solutions Globales")}</p>
              <p className="text-xs text-slate-500">{t("Sea · Air · Land", "Mer · Air · Terre")}</p>
            </div>
          </div>

          <div className="absolute -right-3 top-1/3 hidden h-14 w-14 items-center justify-center rounded-full bg-[#fbb417] text-[#0a1a44] shadow-xl sm:flex">
            <ShieldCheck size={24} />
          </div>
        </div>
      </div>
      <style>{`@keyframes expIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </section>
  );
}
