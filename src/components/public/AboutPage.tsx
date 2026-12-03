"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import { Eyebrow, PageHero, RichText, TriBar } from "@/components/Homepages/parts";
import WebsiteIcon from "@/components/website/WebsiteIcon";
import { useSection } from "@/components/website/WebsiteProvider";

const ACCENTS = ["#fbb417", "#e5007d", "#00bfe0"];

// Dashboard → Website → About → About page
export default function AboutPage() {
  const { t } = useLang();
  const section = useSection("about.main");

  const values = section
    .items([
      {
        icon: "Timer",
        title: t("On time", "À l'heure"),
        text: t("Commitments kept, on every shipment.", "Des engagements tenus, à chaque expédition."),
      },
      {
        icon: "Award",
        title: t("Quality", "Qualité"),
        text: t(
          "The continuous commitment of everyone in our company.",
          "L'engagement continu de chacun dans notre entreprise.",
        ),
      },
      {
        icon: "Handshake",
        title: t("Satisfaction", "Satisfaction"),
        text: t("Everything we do aims to guarantee your satisfaction.", "Tout ce que nous faisons vise à garantir votre satisfaction."),
      },
    ])
    .filter((item) => item.title);

  const image = section.text("imageUrl", "/images/kipe/hub.svg");

  return (
    <>
      <PageHero
        eyebrow={section.text("subtitle", t("About KIPE O-TIME", "À propos de KIPE O-TIME"))}
        title={section.text("title", t("KIPE O-TIME *International Logistics*", "KIPE O-TIME *International Logistics*"))}
        image={image}
      />

      <section className="bg-white px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
        <div className="mx-auto grid max-w-[1400px] items-start gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
          <div>
            <Eyebrow>{t("Who we are", "Qui sommes-nous")}</Eyebrow>
            <RichText
              text={section.text(
                "body",
                t(
                  "KIPE O-TIME International Logistics is based at Kipe Diamond Plaza Road, in Conakry, Guinea.\nWe offer ocean shipping, air freight, logistics & warehousing and central purchasing. We have our own warehouses in Guinea's main ports, contracts with major shipping lines and long-standing cooperation with leading airlines.\nThrough our central purchasing organisation, we make it easier to access products from around the world — products customers had completely given up hope of obtaining.",
                  "KIPE O-TIME International Logistics est basée à Kipe Diamond Plaza Road, à Conakry, en Guinée.\nNous proposons le transport maritime, le fret aérien, la logistique & l'entreposage et une centrale d'achat. Nous disposons de nos propres entrepôts dans les principaux ports de Guinée, de contrats avec les grandes compagnies maritimes et d'une coopération de longue date avec les compagnies aériennes leaders.\nGrâce à notre centrale d'achat, nous facilitons l'accès aux produits du monde entier — des produits que nos clients pensaient introuvables.",
                ),
              )}
              className="[&_p]:text-lg [&_p]:leading-9"
            />
          </div>

          {image && (
            <div className="relative overflow-hidden rounded-[40px] rounded-tr-[140px] bg-[#0a1a44] shadow-[0_30px_80px_rgba(10,26,68,0.2)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0">
                <TriBar className="h-1.5" />
              </div>
            </div>
          )}
        </div>

        {values.length > 0 && (
          <div className="mx-auto mt-20 grid max-w-[1400px] gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {values.map((value, index) => (
              <div
                key={`${value.title}-${index}`}
                className="group rounded-[32px] bg-[#f7f5fb] p-7 ring-1 ring-[#0a1a44]/5 transition-all duration-500 hover:-translate-y-1 hover:bg-white hover:shadow-[0_20px_50px_rgba(10,26,68,0.12)]"
              >
                <div
                  className="mb-5 flex h-14 w-14 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: ACCENTS[index % ACCENTS.length] }}
                >
                  <WebsiteIcon name={value.icon} size={25} strokeWidth={1.8} />
                </div>
                <h3 className="text-xl font-extrabold text-[#0a1a44]">{value.title}</h3>
                {value.text && <p className="mt-2 text-sm leading-7 text-slate-500">{value.text}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
