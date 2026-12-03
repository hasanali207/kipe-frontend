import ServicesPage from "@/components/public/ServicesPage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nos services",
  description:
    "Air cargo, groupage maritime, transport routier, transit-douane, logistique et centrale d'achat : les services de COTEX Cameroun.",
};

export default function Page() {
  return <ServicesPage />;
}
