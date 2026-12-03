"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import { PageHero } from "@/components/Homepages/parts";
import Products from "@/components/Homepages/Products";
import Process from "@/components/Homepages/Process";
import { useSection } from "@/components/website/WebsiteProvider";
import CtaBand from "./CtaBand";

// Dashboard → Website → Service pages → Services page intro (+ Home → Services grid)
export default function ServicesPage() {
  const { t } = useLang();
  const section = useSection("services.page");

  return (
    <>
      <PageHero
        eyebrow={section.text("subtitle", t("Our Services", "Nos Services"))}
        title={section.text(
          "title",
          t("Ocean, air, logistics, *purchasing*", "Maritime, aérien, logistique, *achats*"),
        )}
        text={section.text(
          "body",
          t(
            "Ocean shipping, air freight, logistics & warehousing, trucking, customs and central purchasing: choose the service that fits your goods.",
            "Transport maritime, fret aérien, logistique & entreposage, camionnage, douane et centrale d'achat : choisissez le service adapté à votre marchandise.",
          ),
        )}
        image={section.text("imageUrl", "/images/kipe/port.svg")}
      />
      <Products heading={false} />
      <Process />
      <CtaBand />
    </>
  );
}
