import PurchasePage from "@/components/public/PurchasePage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Centrale d'achat",
  description:
    "Achats en Inde avec COTEX : sourcing, négociation, contrôle qualité et expédition jusqu'au Cameroun (sanitaires, carreaux, textile, équipements).",
};

export default function Page() {
  return <PurchasePage />;
}
