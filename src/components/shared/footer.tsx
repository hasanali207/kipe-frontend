"use client";

import { PillShapes } from "@/components/Homepages/parts";
import { useLang } from "@/components/Homepages/LanguageProvider";
import { useSection, useWebsite } from "@/components/website/WebsiteProvider";
import { telLink } from "@/lib/website";
import { ArrowRight, ArrowUp, ChevronRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import BrandLogo from "./BrandLogo";
import SocialIcons from "./socialIcons";

// ========================================
// FOOTER
// Texts: Dashboard → Website → All pages → Footer
// Phones, email, address, hours, social links: Dashboard → Website → Brand & Contact
// Services column: Dashboard → Website → Home → Services grid
// ========================================

type Label = [en: string, fr: string];

const FALLBACK_SERVICES: { url: string; title: Label }[] = [
  { url: "/services/sea-freight", title: ["Ocean Shipping", "Transport Maritime"] },
  { url: "/services/air-freight", title: ["Air Freight", "Fret Aérien"] },
  { url: "/services/logistics", title: ["Logistics & Warehousing", "Logistique & Entreposage"] },
  { url: "/services/road-transport", title: ["Trucking", "Camionnage"] },
  { url: "/services/customs", title: ["Customs Clearance", "Dédouanement"] },
];

const QUICK_LINKS: { href: string; label: Label }[] = [
  { href: "/", label: ["Home", "Accueil"] },
  { href: "/about", label: ["About KIPE O-TIME", "À propos de KIPE O-TIME"] },
  { href: "/services", label: ["Our Services", "Nos Services"] },
  { href: "/purchase", label: ["Central Purchasing", "Centrale d'Achat"] },
  { href: "/tracking", label: ["Track a Shipment", "Suivre une expédition"] },
  { href: "/open-account", label: ["Open a business account", "Ouvrir un compte pro"] },
  { href: "/contact", label: ["Contact Us", "Contactez-nous"] },
];

function ColumnTitle({ children }: { children: string }) {
  return (
    <h4 className="mb-6 inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-white">
      <span className="h-2 w-2 rounded-full bg-[#e5007d]" />
      {children}
    </h4>
  );
}

const linkClass = "group inline-flex items-center gap-2 text-sm text-white/70 transition hover:text-white";

export default function Footer() {
  const { t } = useLang();
  const { settings } = useWebsite();
  const footer = useSection("global.footer");
  const servicesSection = useSection("home.services");

  const phones = [settings.phone, settings.whatsapp].filter(Boolean) as string[];
  const hours = settings.businessHours || t("Mon - Sat : 9:00 - 17:00", "Lun - Sam : 9:00 - 17:00");

  const services = servicesSection
    .items(FALLBACK_SERVICES.map((item) => ({ url: item.url, title: t(...item.title) })))
    .filter((item) => item.url && item.title)
    .slice(0, 6);

  const ctaButton = footer.text("buttonText", t("Get a Quote", "Obtenez une Cotation"));
  const ctaLink = footer.text("buttonUrl", "/contact#quote");

  return (
    <footer className="relative isolate overflow-hidden bg-[#0a1a44] text-white/80 print:hidden">
      <PillShapes className="-bottom-40 -left-40 -z-10 h-[520px] w-[520px] opacity-10 blur-sm" />
      <div className="pointer-events-none absolute -right-32 top-20 -z-10 h-96 w-96 rounded-full bg-[#00bfe0]/10 blur-[120px]" />

      <div className="h-1 bg-gradient-to-r from-[#fbb417] via-[#e5007d] to-[#00bfe0]" />

      {/* Call to action */}
      {!footer.hidden && (
        <div className="relative mx-auto max-w-[1400px] px-4 pt-14 sm:px-6 lg:px-10">
          <div className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[40px] bg-white p-7 shadow-2xl sm:p-10 lg:flex-row lg:items-center lg:rounded-full lg:py-8 lg:pl-12 lg:pr-8">
            <div className="relative">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#e5007d]">
                {footer.text(
                  "title",
                  t("Ocean · Air · Logistics · Purchasing", "Maritime · Aérien · Logistique · Achats"),
                )}
              </p>
              <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0a1a44] sm:text-3xl">
                {footer.text("subtitle", t("Ready to ship with KIPE O-TIME?", "Prêt à expédier avec KIPE O-TIME ?"))}
              </h3>
            </div>

            <div className="relative flex flex-wrap gap-3">
              <Link
                href={ctaLink}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#e5007d] px-6 text-sm font-extrabold uppercase tracking-wide text-white shadow-lg transition hover:-translate-y-0.5"
              >
                {ctaButton}
                <ArrowRight size={16} />
              </Link>

              {phones[0] && (
                <a
                  href={telLink(phones[0])}
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-[#0a1a44] px-6 text-sm font-bold text-white transition hover:bg-[#00bfe0]"
                >
                  <Phone size={16} />
                  {phones[0]}
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main footer */}
      <div className="relative mx-auto max-w-[1400px] px-4 pb-14 pt-14 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr] lg:gap-10">
          {/* Company */}
          <div>
            <Link href="/" className="inline-flex" aria-label={settings.companyName || "KIPE O-TIME"}>
              <BrandLogo light size="lg" />
            </Link>

            <p className="mt-6 max-w-sm text-sm leading-7 text-white/65">
              {footer.text(
                "body",
                t(
                  "KIPE O-TIME International Logistics: ocean shipping, air freight, logistics & warehousing and central purchasing, from Conakry to the world.",
                  "KIPE O-TIME International Logistics : transport maritime, fret aérien, logistique & entreposage et centrale d'achat, de Conakry vers le monde.",
                ),
              )}
            </p>

            <SocialIcons className="mt-7" />
          </div>

          {/* Services */}
          <div>
            <ColumnTitle>{t("Our Services", "Nos Services")}</ColumnTitle>
            <ul className="space-y-3.5">
              {services.map((item) => (
                <li key={item.url}>
                  <Link href={item.url as string} className={linkClass}>
                    <ChevronRight size={15} className="text-[#00bfe0] transition-transform group-hover:translate-x-1" />
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick links */}
          <div>
            <ColumnTitle>{t("Quick Links", "Liens rapides")}</ColumnTitle>
            <ul className="space-y-3.5">
              {QUICK_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    <ChevronRight size={15} className="text-[#fbb417] transition-transform group-hover:translate-x-1" />
                    {t(...item.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <ColumnTitle>{t("Get in Touch", "Contact")}</ColumnTitle>
            <ul className="space-y-4 text-sm">
              {settings.address && (
                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00bfe0] text-white">
                    <MapPin size={17} />
                  </span>
                  <span className="pt-2 leading-6 text-white/80">{settings.address}</span>
                </li>
              )}

              {phones.length > 0 && (
                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e5007d] text-white">
                    <Phone size={17} />
                  </span>
                  <span className="flex flex-col pt-2 leading-6">
                    {phones.map((phone) => (
                      <a key={phone} href={telLink(phone)} className="font-bold text-white transition hover:text-[#00bfe0]">
                        {phone}
                      </a>
                    ))}
                  </span>
                </li>
              )}

              {settings.email && (
                <li className="flex items-center gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fbb417] text-[#0a1a44]">
                    <Mail size={17} />
                  </span>
                  <a href={`mailto:${settings.email}`} className="break-all font-bold text-white transition hover:text-[#00bfe0]">
                    {settings.email}
                  </a>
                </li>
              )}

              <li className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15">
                  <Clock size={17} />
                </span>
                <span className="text-white/80">{hours}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="relative border-t border-white/10 bg-[#071233]">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-4 px-4 py-5 text-xs text-white/60 sm:flex-row sm:px-6 lg:px-10">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} {settings.companyName || "KIPE O-TIME International Logistics"}.{" "}
            {t("All rights reserved.", "Tous droits réservés.")}
          </p>

          <div className="flex items-center gap-5">
            <Link href="/privacy-policy" className="transition hover:text-white">
              {t("Privacy Policy", "Confidentialité")}
            </Link>
            <Link href="/terms" className="transition hover:text-white">
              {t("Terms of Service", "Conditions")}
            </Link>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              aria-label={t("Back to top", "Retour en haut")}
              title={t("Back to top", "Retour en haut")}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e5007d] text-white transition hover:-translate-y-0.5"
            >
              <ArrowUp size={16} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
