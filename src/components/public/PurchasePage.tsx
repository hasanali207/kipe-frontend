"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import { Eyebrow, Highlight, PageHero, RichText } from "@/components/Homepages/parts";
import Process from "@/components/Homepages/Process";
import Quote from "@/components/Homepages/Quote";
import WebsiteIcon from "@/components/website/WebsiteIcon";
import { useSection } from "@/components/website/WebsiteProvider";
import { ArrowRight, BadgeCheck, Search, Ship, Wallet } from "lucide-react";
import Link from "next/link";

const ACCENTS = ["#fbb417", "#e5007d", "#00bfe0", "#0a1a44"];

// Dashboard → Website → Purchasing center (KIPE O-TIME: Central Purchasing)
export default function PurchasePage() {
  const { t } = useLang();
  const section = useSection("purchase.main");

  const categories = section
    .items([
      {
        icon: "Factory",
        title: t("Mining & energy equipment", "Équipements miniers & énergie"),
        text: t("Machines and parts for natural resources.", "Machines et pièces pour les ressources naturelles."),
      },
      {
        icon: "Building2",
        title: t("Construction materials", "Matériaux de construction"),
        text: t("Tiles, sanitary ware, steel and more.", "Carrelage, sanitaires, acier et plus."),
      },
      {
        icon: "Cpu",
        title: t("Electronics", "Électronique"),
        text: t("Devices, components and accessories.", "Appareils, composants et accessoires."),
      },
      {
        icon: "Package",
        title: t("Consumer goods", "Biens de consommation"),
        text: t("Products for retail and wholesale.", "Produits pour le détail et le gros."),
      },
    ])
    .filter((item) => item.title);

  const steps = [
    {
      icon: Search,
      title: t("Sourcing", "Recherche"),
      text: t("We find the product, even the hardest to get.", "Nous trouvons le produit, même le plus rare."),
    },
    {
      icon: Wallet,
      title: t("Negotiation", "Négociation"),
      text: t("Best price and clear conditions.", "Meilleur prix et conditions claires."),
    },
    {
      icon: BadgeCheck,
      title: t("Quality control", "Contrôle qualité"),
      text: t("Goods checked before loading.", "Marchandise vérifiée avant chargement."),
    },
    {
      icon: Ship,
      title: t("Shipping", "Expédition"),
      text: t("Transport and customs to Guinea.", "Transport et douane jusqu'en Guinée."),
    },
  ];

  if (section.hidden) {
    return <PageHero title={t("Central Purchasing", "Centrale d'Achat")} text={t("Coming soon.", "Bientôt disponible.")} />;
  }

  return (
    <>
      <PageHero
        eyebrow={section.text("subtitle", t("Central Purchasing", "Centrale d'Achat"))}
        title={section.text(
          "title",
          t("Products from around the world, *within reach*", "Les produits du monde entier, *à portée de main*"),
        )}
        image={section.text("imageUrl", "/images/kipe/network.svg")}
      >
        <Link
          href={section.text("buttonUrl", "/contact#quote")}
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#e5007d] px-7 py-4 text-sm font-extrabold uppercase tracking-wide text-white shadow-[0_12px_30px_rgba(229,0,125,0.4)] transition hover:-translate-y-1"
        >
          {section.text("buttonText", t("Ask for a quote", "Demander une cotation"))}
          <ArrowRight size={16} />
        </Link>
      </PageHero>

      <section className="bg-white px-5 py-20 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-[1400px]">
          <div className="max-w-3xl">
            <Eyebrow>{t("How we buy for you", "Comment nous achetons pour vous")}</Eyebrow>
            <RichText
              text={section.text(
                "body",
                t(
                  "Through our central purchasing organisation, we make it easier to access products from around the world – products that customers had completely given up hope of obtaining.\nThe quality of our products and services is the result of the continuous commitment of everyone in our company, all with the aim of guaranteeing your satisfaction.",
                  "Grâce à notre centrale d'achat, nous facilitons l'accès aux produits du monde entier – des produits que nos clients avaient complètement renoncé à obtenir.\nLa qualité de nos produits et services est le fruit de l'engagement continu de chacun dans notre entreprise, avec un seul but : garantir votre satisfaction.",
                ),
              )}
              className="[&_p]:text-lg [&_p]:leading-9"
            />
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="relative rounded-[28px] bg-[#f7f5fb] p-6 ring-1 ring-[#0a1a44]/5">
                  <span className="absolute right-5 top-5 rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#0a1a44]/40">
                    {index + 1}
                  </span>
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: ACCENTS[index % ACCENTS.length] }}
                  >
                    <Icon size={21} />
                  </span>
                  <h3 className="mt-5 font-extrabold text-[#0a1a44]">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-500">{step.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {categories.length > 0 && (
        <section className="bg-[#0a1a44] px-5 py-20 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-[1400px]">
            <div className="mb-12 max-w-2xl">
              <Eyebrow light>{t("What we source", "Ce que nous achetons")}</Eyebrow>
              <h2 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                <Highlight
                  text={t("Product *categories*", "Catégories de *produits*")}
                  className="bg-gradient-to-r from-[#fbb417] via-[#ff4fa3] to-[#00bfe0] bg-clip-text text-transparent"
                />
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((category, index) => (
                <div
                  key={`${category.title}-${index}`}
                  className="group overflow-hidden rounded-[28px] bg-white transition-all duration-500 hover:-translate-y-2"
                >
                  {category.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={category.imageUrl} alt="" loading="lazy" className="h-44 w-full object-cover" />
                  ) : (
                    <div
                      className="flex h-32 items-center justify-center text-white"
                      style={{ backgroundColor: ACCENTS[index % ACCENTS.length] }}
                    >
                      <WebsiteIcon name={category.icon} size={44} strokeWidth={1.5} />
                    </div>
                  )}
                  <div className="p-6">
                    <h3 className="text-lg font-extrabold text-[#0a1a44]">{category.title}</h3>
                    {category.text && <p className="mt-2 text-sm leading-6 text-slate-500">{category.text}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <Process />
      <Quote />
    </>
  );
}
