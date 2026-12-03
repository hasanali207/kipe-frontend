"use client";

import WebsiteIcon from "@/components/website/WebsiteIcon";
import { useSection } from "@/components/website/WebsiteProvider";
import { useLang } from "./LanguageProvider";

// Dashboard → Website → Home → Facts band  (KPI tiles)
const ACCENTS = ["#fbb417", "#e5007d", "#00bfe0", "#0a1a44"];

export default function Facts() {
  const { t } = useLang();
  const section = useSection("home.facts");

  const items = section
    .items([
      {
        icon: "Globe2",
        title: t("Worldwide", "Monde entier"),
        text: t("Import and export", "Import et export"),
      },
      {
        icon: "Handshake",
        title: t("Contract rates", "Tarifs contractuels"),
        text: t("With major shipping lines", "Avec les grandes compagnies"),
      },
      {
        icon: "Warehouse",
        title: t("Bonded warehouses", "Entrepôts sous douane"),
        text: t("Kaloum & Kipe ports", "Ports de Kaloum & Kipe"),
      },
      {
        icon: "Clock",
        title: t("Mon - Sat", "Lun - Sam"),
        text: "9:00 - 17:00, Conakry",
      },
    ])
    .slice(0, 4);

  if (section.hidden || !items.length) return null;

  const columns =
    items.length >= 4 ? "lg:grid-cols-4" : items.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2";

  return (
    <section className="relative z-10 bg-[#f7f5fb] px-5 pb-16 sm:px-8 lg:px-10">
      <div className={`mx-auto grid max-w-[1400px] grid-cols-1 gap-4 sm:grid-cols-2 ${columns}`}>
        {items.map((item, index) => {
          const accent = ACCENTS[index % ACCENTS.length];
          const dark = index % ACCENTS.length === 3;

          return (
            <div
              key={`${item.title}-${index}`}
              className={`group relative flex items-center gap-4 overflow-hidden rounded-full py-3 pl-3 pr-6 shadow-sm ring-1 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
                dark ? "bg-[#0a1a44] ring-[#0a1a44]" : "bg-white ring-[#0a1a44]/5"
              }`}
            >
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: dark ? "#e5007d" : accent }}
              >
                <WebsiteIcon name={item.icon} className="h-6 w-6" strokeWidth={1.8} />
              </div>

              <div className="min-w-0">
                <h3 className={`text-base font-extrabold leading-6 ${dark ? "text-white" : "text-[#0a1a44]"}`}>
                  {item.value || item.title}
                </h3>
                <p className={`text-sm leading-5 ${dark ? "text-white/70" : "text-slate-500"}`}>{item.text}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
