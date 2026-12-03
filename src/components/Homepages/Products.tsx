"use client";

import WebsiteIcon from "@/components/website/WebsiteIcon";
import { useSection } from "@/components/website/WebsiteProvider";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useLang } from "./LanguageProvider";
import { Eyebrow, Highlight, PillShapes } from "./parts";

const ACCENTS = ["#00bfe0", "#e5007d", "#fbb417"];

// "Our services" grid. Dashboard → Website → Home → Services grid
// `heading={false}` = only the cards (used on /services, which has its own header)
export default function Products({ heading = true }: { heading?: boolean }) {
  const { t } = useLang();
  const section = useSection("home.services");

  const services = section
    .items([
      {
        icon: "Ship",
        title: t("Ocean Shipping", "Transport Maritime"),
        text: t(
          "Regular door-to-door or port-to-door LCL and FCL services to and from China, EU ports and the rest of the world.",
          "Services LCL et FCL réguliers, porte-à-porte ou port-à-porte, depuis et vers la Chine, l'Europe et le reste du monde.",
        ),
        url: "/services/sea-freight",
      },
      {
        icon: "Plane",
        title: t("Air Freight", "Fret Aérien"),
        text: t(
          "Leading airlines and a global partner network for reliable, cost-effective delivery.",
          "Des compagnies aériennes leaders et un réseau mondial pour une livraison fiable et économique.",
        ),
        url: "/services/air-freight",
      },
      {
        icon: "Warehouse",
        title: t("Logistics & Warehousing", "Logistique & Entreposage"),
        text: t(
          "General and bonded warehouses in Guinea's main ports, pick & pack and stock management.",
          "Entrepôts généraux et sous douane dans les ports de Guinée, préparation et gestion des stocks.",
        ),
        url: "/services/logistics",
      },
      {
        icon: "Truck",
        title: t("Trucking", "Camionnage"),
        text: t(
          "Inland transport from the port to your site, including heavy equipment.",
          "Transport terrestre du port à votre site, y compris les équipements lourds.",
        ),
        url: "/services/road-transport",
      },
      {
        icon: "FileCheck2",
        title: t("Customs Clearance", "Dédouanement"),
        text: t(
          "Customs formalities and clearance for your imports and exports.",
          "Formalités douanières et dédouanement de vos importations et exportations.",
        ),
        url: "/services/customs",
      },
      {
        icon: "ShoppingCart",
        title: t("Central Purchasing", "Centrale d'Achat"),
        text: t(
          "Products from around the world, even those you had given up hope of obtaining.",
          "Des produits du monde entier, même ceux que vous pensiez introuvables.",
        ),
        url: "/purchase",
      },
    ])
    .filter((item) => item.title);

  if ((heading && section.hidden) || !services.length) return null;

  return (
    <section
      id="services"
      className={`relative isolate overflow-hidden bg-[#0a1a44] px-5 sm:px-8 lg:px-10 ${
        heading ? "py-20 sm:py-24" : "py-16 sm:py-20"
      }`}
    >
      <PillShapes className="-right-40 bottom-0 -z-10 h-[460px] w-[460px] opacity-15 blur-sm" />
      <div className="pointer-events-none absolute -left-32 top-0 -z-10 h-80 w-80 rounded-full bg-[#e5007d]/20 blur-[110px]" />

      <div className="relative mx-auto max-w-[1400px]">
        {heading && (
          <div className="mb-12 flex flex-col justify-between gap-6 sm:mb-14 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <Eyebrow light>{section.text("subtitle", t("Our Services", "Nos Services"))}</Eyebrow>

              <h2 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
                <Highlight
                  text={section.text(
                    "title",
                    t(
                      "Everything your cargo needs, *on time*",
                      "Tout ce qu'il faut à votre fret, *à l'heure*",
                    ),
                  )}
                  className="bg-gradient-to-r from-[#fbb417] via-[#ff4fa3] to-[#00bfe0] bg-clip-text text-transparent"
                />
              </h2>
            </div>

            <Link
              href="/services"
              className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-extrabold uppercase tracking-wide text-[#0a1a44] transition duration-300 hover:-translate-y-0.5 hover:bg-[#fbb417]"
            >
              {t("All services", "Tous les services")}
              <ArrowRight size={16} />
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service, index) => {
            const accent = ACCENTS[index % ACCENTS.length];

            return (
              <Link
                key={`${service.title}-${index}`}
                href={service.url || "/contact#quote"}
                className="group relative flex flex-col overflow-hidden rounded-[28px] bg-white/[0.06] p-7 ring-1 ring-white/10 backdrop-blur transition-all duration-500 hover:-translate-y-2 hover:bg-white hover:ring-white sm:p-8"
              >
                {service.imageUrl && (
                  <div className="relative -mx-7 -mt-7 mb-7 h-44 overflow-hidden sm:-mx-8 sm:-mt-8">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={service.imageUrl}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                )}

                <div className="flex items-start justify-between">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg"
                    style={{ backgroundColor: accent }}
                  >
                    <WebsiteIcon name={service.icon} size={26} strokeWidth={1.8} />
                  </div>

                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-all duration-500 group-hover:rotate-45 group-hover:bg-[#0a1a44]">
                    <ArrowUpRight size={18} />
                  </span>
                </div>

                <h3 className="mt-7 text-xl font-extrabold text-white transition-colors duration-500 group-hover:text-[#0a1a44]">
                  {service.title}
                </h3>

                {service.text && (
                  <p className="mt-3 flex-1 text-sm leading-7 text-white/65 transition-colors duration-500 group-hover:text-slate-500">
                    {service.text}
                  </p>
                )}

                <span className="mt-7 h-1.5 w-12 rounded-full transition-all duration-500 group-hover:w-24" style={{ backgroundColor: accent }} />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
