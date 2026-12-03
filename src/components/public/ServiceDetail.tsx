"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import { Eyebrow, PageHero, RichText, TriBar } from "@/components/Homepages/parts";
import Quote from "@/components/Homepages/Quote";
import WebsiteIcon from "@/components/website/WebsiteIcon";
import { useSection } from "@/components/website/WebsiteProvider";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";

type Item = { icon?: string; title: string; text?: string };

const ACCENTS = ["#e5007d", "#00bfe0", "#fbb417"];

// One service page: Dashboard → Website → Service pages → <service>
export default function ServiceDetail({ slug }: { slug: string }) {
  const { t } = useLang();
  const section = useSection(`service.${slug}`);
  const services = useSection("home.services");

  // KIPE O-TIME service texts, used while the dashboard has no text for this page
  const fallback: Record<
    string,
    { title: string; subtitle: string; body: string; image: string; features: Item[] }
  > = {
    "sea-freight": {
      title: t("Ocean Shipping", "Transport Maritime"),
      subtitle: t(
        "Importing and exporting worldwide, FCL and LCL.",
        "Import et export dans le monde entier, FCL et LCL.",
      ),
      body: t(
        "Thanks to our agent contract rates, we help you book space with carriers in China.\nWe offer regular door-to-door or port-to-door LCL and FCL services to and from the major ports and cities of China, EU ports and the rest of the world.\nOur experienced team assists with all aspects of imports and exports by sea between partners and factories.",
        "Grâce aux tarifs contractuels de notre agent, nous vous aidons à réserver de l'espace auprès des transporteurs en Chine.\nNous proposons des services LCL et FCL réguliers, porte-à-porte ou port-à-porte, depuis et vers les grands ports et villes de Chine, les ports de l'UE et le reste du monde.\nNotre équipe expérimentée vous accompagne sur tous les aspects des importations et exportations maritimes entre partenaires et usines.",
      ),
      image: "/images/kipe/port.svg",
      features: [
        { icon: "Globe2", title: t("Worldwide import & export", "Import & export mondial") },
        { icon: "Handshake", title: t("Contracts with major shipping lines", "Contrats avec les grandes compagnies") },
        { icon: "Container", title: t("FCL & LCL, door-to-door or port-to-door", "FCL & LCL, porte-à-porte ou port-à-porte") },
        { icon: "Truck", title: t("Trucking and customs clearance", "Camionnage et dédouanement") },
        { icon: "Ship", title: t("Ocean freight and booking service", "Fret maritime et service de réservation") },
        { icon: "Users", title: t("Experienced import / export team", "Équipe import / export expérimentée") },
        { icon: "Warehouse", title: t("Container unloading and warehousing at each major port", "Dépotage et entreposage dans chaque grand port") },
      ],
    },
    "air-freight": {
      title: t("Air Freight", "Fret Aérien"),
      subtitle: t(
        "Reliable and cost-effective delivery of your consignment.",
        "Une livraison fiable et économique de vos envois.",
      ),
      body: t(
        "We have cooperated with many leading airlines for years, with an extensive network of dedicated partners across the globe.\nTransportation by air has become essential for both buyers and sellers. O-TIME's air division is well positioned to meet any challenge by air.",
        "Nous coopérons depuis des années avec de nombreuses compagnies aériennes leaders et un vaste réseau de partenaires dédiés à travers le monde.\nLe transport aérien est devenu essentiel pour les acheteurs comme pour les vendeurs. La division aérienne d'O-TIME est prête à relever tous les défis.",
      ),
      image: "/images/kipe/network.svg",
      features: [
        { icon: "Headphones", title: t("Tailor-made customer service", "Service client sur mesure") },
        { icon: "MapPin", title: t("Tracking and tracing", "Suivi et traçabilité") },
        { icon: "Plane", title: t("Direct and consolidated services", "Services directs et groupés") },
        { icon: "Warehouse", title: t("Bonded warehouse", "Entrepôt sous douane") },
        { icon: "FileCheck2", title: t("Customs formalities and clearance", "Formalités et dédouanement") },
      ],
    },
    logistics: {
      title: t("Logistics & Warehousing", "Logistique & Entreposage"),
      subtitle: t(
        "Our own warehouses in Guinea's main ports: Kaloum, Kipe.",
        "Nos propres entrepôts dans les principaux ports de Guinée : Kaloum, Kipe.",
      ),
      body: t(
        "## Warehouse service\nO-Time Logistics has its own warehouses in Guinea's main ports. Our flexibility allows us to work with all sizes of enterprise, with a range of storage options in China and worldwide.\n## Logistics\nO-TIME LOGISTIC handles all logistics, transport, storage and management of the equipment essential for the exploration, extraction and processing of natural resources — from China, the United States, France and the UK to Africa, the Americas, Asia and Europe.",
        "## Service d'entreposage\nO-Time Logistics dispose de ses propres entrepôts dans les principaux ports de Guinée. Notre flexibilité nous permet de travailler avec des entreprises de toutes tailles, avec une gamme d'options de stockage en Chine et dans le monde.\n## Logistique\nO-TIME LOGISTIC gère toute la logistique, le transport, le stockage et la gestion des équipements essentiels à l'exploration, l'extraction et la transformation des ressources naturelles — depuis la Chine, les États-Unis, la France et le Royaume-Uni vers l'Afrique, les Amériques, l'Asie et l'Europe.",
      ),
      image: "/images/kipe/hub.svg",
      features: [
        { icon: "Warehouse", title: t("General and bonded warehouses in Guinea's main ports", "Entrepôts généraux et sous douane dans les ports de Guinée") },
        { icon: "Container", title: t("Container unloading, sorting and storage", "Dépotage, tri et stockage de conteneurs") },
        { icon: "Boxes", title: t("Pick & pack and stock management", "Préparation de commandes et gestion des stocks"), text: t("Labelling, packing, scanning, re-packing.", "Étiquetage, emballage, scan, reconditionnement.") },
        { icon: "LayoutGrid", title: t("Carton sorting to marks", "Tri des cartons par marques") },
        { icon: "Package", title: t("Palletisation / shrink wrapping", "Palettisation / filmage") },
        { icon: "Route", title: t("Export and import service", "Service export et import") },
      ],
    },
    "road-transport": {
      title: t("Trucking", "Camionnage"),
      subtitle: t(
        "From the port to your site, across Guinea.",
        "Du port jusqu'à votre site, partout en Guinée.",
      ),
      body: t(
        "We provide trucking from the ports of Conakry to your warehouse, project or mine site, including oversized and heavy equipment.",
        "Nous assurons le camionnage depuis les ports de Conakry jusqu'à votre entrepôt, chantier ou site minier, y compris pour les équipements lourds et hors gabarit.",
      ),
      image: "/images/kipe/hub.svg",
      features: [
        { icon: "Truck", title: t("Container and bulk trucking", "Transport de conteneurs et vrac") },
        { icon: "Factory", title: t("Heavy equipment for mining and energy", "Équipements lourds pour mines et énergie") },
      ],
    },
    customs: {
      title: t("Customs Clearance", "Dédouanement"),
      subtitle: t(
        "Customs formalities for your imports and exports.",
        "Formalités douanières de vos importations et exportations.",
      ),
      body: t(
        "We handle the customs clearance of your goods at the ports and airport of Conakry, so your cargo is released quickly and safely.",
        "Nous prenons en charge le dédouanement de vos marchandises aux ports et à l'aéroport de Conakry, pour une mainlevée rapide et sûre.",
      ),
      image: "/images/kipe/port.svg",
      features: [
        { icon: "FileCheck2", title: t("Import and export declarations", "Déclarations d'import et d'export") },
        { icon: "Warehouse", title: t("Bonded warehouse", "Entrepôt sous douane") },
      ],
    },
  };

  const base = fallback[slug];
  const features = section.items(base?.features ?? []).filter((item) => item.title);
  const others = services
    .items([])
    .filter((item) => item.url && item.title && item.url !== `/services/${slug}`)
    .slice(0, 4);

  const title = section.text("title", base?.title ?? slug);
  const image = section.text("imageUrl", base?.image ?? "");
  const body = section.text("body", base?.body ?? "");

  return (
    <>
      <PageHero
        eyebrow={t("Our Services", "Nos Services")}
        title={title}
        text={section.text("subtitle", base?.subtitle ?? "")}
        image={image}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={section.text("buttonUrl", "/contact#quote")}
            className="inline-flex items-center gap-2 rounded-full bg-[#e5007d] px-7 py-4 text-sm font-extrabold uppercase tracking-wide text-white shadow-[0_12px_30px_rgba(229,0,125,0.4)] transition hover:-translate-y-1"
          >
            {section.text("buttonText", t("Get a Quote", "Demander une cotation"))}
            <ArrowRight size={16} />
          </Link>
        </div>
      </PageHero>

      <section className="bg-white px-5 py-20 sm:px-8 lg:px-10">
        <div className="mx-auto grid max-w-[1400px] gap-14 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
          <div>
            <Eyebrow>{title}</Eyebrow>
            {body && <RichText text={body} className="[&_p]:text-lg [&_p]:leading-9" />}

            {features.length > 0 && (
              <div className="mt-10 grid gap-3 sm:grid-cols-2">
                {features.map((feature, index) => (
                  <div
                    key={`${feature.title}-${index}`}
                    className="flex items-start gap-4 rounded-[24px] bg-[#f7f5fb] p-4 ring-1 ring-[#0a1a44]/5 transition hover:bg-white hover:shadow-md"
                  >
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: ACCENTS[index % ACCENTS.length] }}
                    >
                      <WebsiteIcon name={feature.icon} fallback="CheckCircle2" size={19} />
                    </span>
                    <div className="pt-1">
                      <h3 className="font-extrabold leading-6 text-[#0a1a44]">{feature.title}</h3>
                      {feature.text && <p className="mt-1 text-sm leading-6 text-slate-500">{feature.text}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {others.length > 0 && (
            <aside className="h-fit overflow-hidden rounded-[32px] bg-[#0a1a44] lg:sticky lg:top-28">
              <TriBar />
              <div className="p-6">
                <h2 className="mb-4 text-xs font-extrabold uppercase tracking-[0.18em] text-white/50">
                  {t("Other services", "Autres services")}
                </h2>
                <div className="space-y-2">
                  {others.map((item, index) => (
                    <Link
                      key={item.url}
                      href={item.url as string}
                      className="group flex items-center gap-3 rounded-full bg-white/[0.06] p-2 pr-4 ring-1 ring-white/10 transition hover:bg-white"
                    >
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: ACCENTS[index % ACCENTS.length] }}
                      >
                        <WebsiteIcon name={item.icon} size={18} />
                      </span>
                      <span className="flex-1 text-sm font-bold text-white transition group-hover:text-[#0a1a44]">
                        {item.title}
                      </span>
                      <ArrowUpRight size={16} className="text-white/40 transition group-hover:text-[#e5007d]" />
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </section>

      <Quote />
    </>
  );
}
