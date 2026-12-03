"use client";

import LangSwitch from "@/components/Homepages/LangSwitch";
import { useLang } from "@/components/Homepages/LanguageProvider";
import WebsiteIcon from "@/components/website/WebsiteIcon";
import { useSection, useWebsite } from "@/components/website/WebsiteProvider";
import { telLink } from "@/lib/website";
import {
  ArrowRight,
  ChevronDown,
  Clock,
  LogIn,
  Mail,
  MapPin,
  Menu,
  PackageSearch,
  Phone,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import BrandLogo from "./BrandLogo";

// ========================================
// NAVBAR
// Phones, email, address, hours: Dashboard → Website → Brand & Contact
// Services in the menu: Dashboard → Website → Home → Services grid
// ========================================

type Label = [en: string, fr: string];
type NavItem = { href: string; label: Label; services?: boolean };

const QUOTE_LINK = "/contact#quote";
const TRACK_LINK = "/tracking";
const LOGIN_LINK = "/login";

// used only when the website API cannot be reached
const FALLBACK_SERVICES = [
  {
    url: "/services/sea-freight",
    icon: "Ship",
    title: ["Ocean Shipping", "Transport Maritime"],
    text: ["FCL & LCL, China · EU · world", "FCL & LCL, Chine · UE · monde"],
  },
  {
    url: "/services/air-freight",
    icon: "Plane",
    title: ["Air Freight", "Fret Aérien"],
    text: ["Direct and consolidated services", "Services directs et groupés"],
  },
  {
    url: "/services/logistics",
    icon: "Warehouse",
    title: ["Logistics & Warehousing", "Logistique & Entreposage"],
    text: ["Our warehouses in Guinea's ports", "Nos entrepôts dans les ports de Guinée"],
  },
  {
    url: "/services/road-transport",
    icon: "Truck",
    title: ["Trucking", "Camionnage"],
    text: ["From the port to your site", "Du port jusqu'à votre site"],
  },
  {
    url: "/services/customs",
    icon: "FileCheck2",
    title: ["Customs Clearance", "Dédouanement"],
    text: ["Formalities and clearance", "Formalités et dédouanement"],
  },
] as const;

const NAVIGATION: NavItem[] = [
  { href: "/", label: ["Home", "Accueil"] },
  { href: "/about", label: ["About Us", "À propos"] },
  { href: "/services", label: ["Our Services", "Nos Services"], services: true },
  { href: "/purchase", label: ["Central Purchasing", "Centrale d'Achat"] },
  { href: "/contact", label: ["Contact Us", "Contactez-nous"] },
];

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

export default function NavBar() {
  const { t } = useLang();
  const { settings } = useWebsite();
  const servicesSection = useSection("home.services");
  const pathname = usePathname() ?? "/";

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);

  const servicesRef = useRef<HTMLDivElement>(null);

  const phones = [settings.phone, settings.whatsapp].filter(Boolean) as string[];
  const hours =
    settings.businessHours || t("Mon - Sat : 9:00 - 17:00", "Lun - Sam : 9:00 - 17:00");

  // services menu: the cards from the dashboard (only the ones with a link)
  const services = servicesSection
    .items(
      FALLBACK_SERVICES.map((item) => ({
        url: item.url,
        icon: item.icon,
        title: t(...(item.title as unknown as Label)),
        text: t(...(item.text as unknown as Label)),
      })),
    )
    .filter((item) => item.url && item.title);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setServicesOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setServicesOpen(false);
        setMobileOpen(false);
      }
    };

    const onClick = (e: MouseEvent) => {
      if (!servicesRef.current?.contains(e.target as Node)) setServicesOpen(false);
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);


  return (
    <>
      {/* ==============================
          TOP CONTACT BAR (scrolls away)
      ============================== */}

      <div className="relative z-40 bg-[#0a1a44] text-white print:hidden">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-2 text-xs sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-x-5">
            {phones.map((phone, index) => (
              <a
                key={phone}
                href={telLink(phone)}
                className={`shrink-0 items-center gap-1.5 font-semibold transition hover:text-[#00bfe0] ${
                  index === 0 ? "flex" : "hidden sm:flex"
                }`}
              >
                <Phone size={13} className="text-[#fbb417]" />
                {phone}
              </a>
            ))}

            {settings.email && (
              <a
                href={`mailto:${settings.email}`}
                className="hidden items-center gap-1.5 transition hover:text-[#00bfe0] md:flex"
              >
                <Mail size={13} className="text-[#e5007d]" />
                {settings.email}
              </a>
            )}

            {settings.address && (
              <span className="hidden min-w-0 items-center gap-1.5 text-white/75 xl:flex">
                <MapPin size={13} className="shrink-0 text-[#00bfe0]" />
                <span className="truncate">{settings.address}</span>
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-4">
            <span className="hidden items-center gap-1.5 text-white/75 lg:flex">
              <Clock size={13} className="text-[#00bfe0]" />
              {hours}
            </span>

            <LangSwitch dark />
          </div>
        </div>
        <div className="h-[3px] bg-gradient-to-r from-[#fbb417] via-[#e5007d] to-[#00bfe0]" />
      </div>

      {/* ==============================
          MAIN HEADER (floating pill, stays on top)
      ============================== */}

      <header
        className={`sticky top-0 z-50 w-full transition-all duration-300 print:hidden ${
          scrolled ? "bg-transparent px-3 pt-3 sm:px-5" : "bg-white"
        }`}
      >
        <div
          className={`mx-auto flex max-w-[1400px] items-center justify-between gap-4 transition-all duration-300 ${
            scrolled
              ? "h-16 rounded-full bg-white/90 px-3 pl-5 shadow-[0_12px_40px_rgba(10,26,68,0.18)] ring-1 ring-[#0a1a44]/10 backdrop-blur-xl"
              : "h-[78px] px-4 sm:px-6 xl:px-10"
          }`}
        >
          <Link href="/" className="flex shrink-0 items-center" aria-label={settings.companyName || "KIPE O-TIME"}>
            <BrandLogo size="sm" />
          </Link>

          {/* Desktop navigation */}

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAVIGATION.map((item) => {
              const active = isActive(pathname, item.href);

              const linkClass = `relative flex h-10 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[13px] font-bold transition xl:px-4 ${
                active ? "bg-[#0a1a44] text-white" : "text-[#0a1a44] hover:bg-[#f7f5fb] hover:text-[#e5007d]"
              }`;

              if (!item.services || !services.length) {
                return (
                  <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={linkClass}>
                    {t(...item.label)}
                  </Link>
                );
              }

              return (
                <div
                  key={item.href}
                  ref={servicesRef}
                  className="relative"
                  onMouseEnter={() => setServicesOpen(true)}
                  onMouseLeave={() => setServicesOpen(false)}
                >
                  <Link
                    href={item.href}
                    aria-haspopup="true"
                    aria-expanded={servicesOpen}
                    onFocus={() => setServicesOpen(true)}
                    className={linkClass}
                  >
                    {t(...item.label)}
                    <ChevronDown
                      size={15}
                      className={`transition-transform duration-200 ${servicesOpen ? "rotate-180" : ""}`}
                    />
                  </Link>

                  <div
                    className={`absolute left-1/2 top-full z-50 w-[660px] -translate-x-1/2 pt-4 transition-all duration-200 ${
                      servicesOpen ? "visible translate-y-0 opacity-100" : "invisible translate-y-2 opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden rounded-[32px] bg-white shadow-[0_30px_70px_rgba(10,26,68,0.22)] ring-1 ring-[#0a1a44]/10">
                      <div className="h-1 bg-gradient-to-r from-[#fbb417] via-[#e5007d] to-[#00bfe0]" />
                      <div className="grid grid-cols-2 gap-1.5 p-3">
                        {services.map((service, index) => (
                          <Link
                            key={service.url}
                            href={service.url as string}
                            className="group flex items-start gap-3 rounded-[22px] p-3 transition hover:bg-[#f7f5fb]"
                          >
                            <span
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white"
                              style={{ backgroundColor: ["#e5007d", "#00bfe0", "#fbb417"][index % 3] }}
                            >
                              <WebsiteIcon name={service.icon} size={19} />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-extrabold text-[#0a1a44]">{service.title}</span>
                              {service.text && (
                                <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-slate-500">
                                  {service.text}
                                </span>
                              )}
                            </span>
                          </Link>
                        ))}
                      </div>

                      <Link
                        href={QUOTE_LINK}
                        className="m-3 mt-0 flex items-center justify-between gap-3 rounded-full bg-[#0a1a44] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#e5007d]"
                      >
                        {t(
                          "Not sure which service fits? Ask for a free quote.",
                          "Vous hésitez ? Demandez une cotation gratuite.",
                        )}
                        <ArrowRight size={16} className="shrink-0" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>

          {/* Actions */}

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={TRACK_LINK}
              title={t("Track a shipment", "Suivre une expédition")}
              className="hidden h-11 items-center gap-2 rounded-full bg-[#f7f5fb] px-4 text-[13px] font-bold text-[#0a1a44] ring-1 ring-[#0a1a44]/10 transition hover:text-[#e5007d] xl:inline-flex"
            >
              <PackageSearch size={16} />
              <span className="hidden 2xl:inline">{t("Track", "Suivi")}</span>
            </Link>

            <Link
              href={LOGIN_LINK}
              title={t("Login", "Connexion")}
              className="hidden h-11 items-center gap-2 rounded-full px-4 text-[13px] font-bold text-[#0a1a44] ring-1 ring-[#0a1a44]/15 transition hover:bg-[#0a1a44] hover:text-white sm:inline-flex"
            >
              <LogIn size={16} />
              <span className="lg:hidden min-[1400px]:inline">{t("Login", "Connexion")}</span>
            </Link>

            <Link
              href={QUOTE_LINK}
              className="hidden h-11 items-center gap-2 whitespace-nowrap rounded-full bg-[#e5007d] px-5 text-[13px] font-extrabold uppercase tracking-wide text-white shadow-[0_8px_20px_rgba(229,0,125,0.35)] transition hover:-translate-y-0.5 hover:bg-[#ff1a8f] sm:inline-flex"
            >
              <span className="min-[1400px]:hidden">{t("Quote", "Cotation")}</span>
              <span className="hidden min-[1400px]:inline">{t("Get a Quote", "Obtenez une Cotation")}</span>
              <ArrowRight size={15} className="hidden xl:block" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0a1a44] text-white transition hover:bg-[#e5007d] lg:hidden"
              aria-label={t("Toggle navigation", "Ouvrir le menu")}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {/* ==============================
            MOBILE NAVIGATION
        ============================== */}

        {mobileOpen && (
          <div
            className={`max-h-[calc(100vh-5rem)] overflow-y-auto bg-white shadow-xl lg:hidden ${
              scrolled ? "mx-auto mt-2 max-w-[1400px] rounded-[28px] ring-1 ring-[#0a1a44]/10" : "border-t border-slate-100"
            }`}
          >
            <div className="flex flex-col gap-1 px-4 py-4 sm:px-6">
              {NAVIGATION.map((item) => {
                const active = isActive(pathname, item.href);

                const rowClass = `flex items-center justify-between rounded-full px-5 py-3.5 text-sm font-bold transition ${
                  active ? "bg-[#0a1a44] text-white" : "text-[#0a1a44] hover:bg-[#f7f5fb]"
                }`;

                if (!item.services || !services.length) {
                  return (
                    <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={rowClass}>
                      {t(...item.label)}
                    </Link>
                  );
                }

                return (
                  <div key={item.href}>
                    <button
                      type="button"
                      aria-expanded={mobileServicesOpen}
                      onClick={() => setMobileServicesOpen((prev) => !prev)}
                      className={`${rowClass} w-full text-left`}
                    >
                      {t(...item.label)}
                      <ChevronDown size={17} className={`transition-transform ${mobileServicesOpen ? "rotate-180" : ""}`} />
                    </button>

                    {mobileServicesOpen && (
                      <div className="ml-4 mt-1 flex flex-col gap-1 border-l-2 border-[#e5007d]/30 pl-3">
                        <Link
                          href="/services"
                          onClick={() => setMobileOpen(false)}
                          className="rounded-full px-3 py-2.5 text-sm font-extrabold text-[#e5007d]"
                        >
                          {t("All services", "Tous les services")}
                        </Link>

                        {services.map((service, index) => (
                          <Link
                            key={service.url}
                            href={service.url as string}
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center gap-3 rounded-full px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-[#f7f5fb] hover:text-[#e5007d]"
                          >
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
                              style={{ backgroundColor: ["#e5007d", "#00bfe0", "#fbb417"][index % 3] }}
                            >
                              <WebsiteIcon name={service.icon} size={16} />
                            </span>
                            {service.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                <Link
                  href={TRACK_LINK}
                  onClick={() => setMobileOpen(false)}
                  className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#f7f5fb] text-sm font-bold text-[#0a1a44] ring-1 ring-[#0a1a44]/10"
                >
                  <PackageSearch size={16} />
                  {t("Track", "Suivi")}
                </Link>

                <Link
                  href={QUOTE_LINK}
                  onClick={() => setMobileOpen(false)}
                  className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#e5007d] text-sm font-extrabold text-white"
                >
                  {t("Get a Quote", "Cotation")}
                  <ArrowRight size={15} />
                </Link>
              </div>

              <Link
                href={LOGIN_LINK}
                onClick={() => setMobileOpen(false)}
                className="mt-2 flex h-12 items-center justify-center gap-2 rounded-full bg-[#0a1a44] text-sm font-bold text-white transition hover:bg-[#e5007d]"
              >
                <LogIn size={16} />
                {t("Login", "Connexion")}
              </Link>

              <div className="mt-3 space-y-2.5 rounded-[24px] bg-[#f7f5fb] p-4 text-sm text-slate-600">
                {settings.email && (
                  <a href={`mailto:${settings.email}`} className="flex items-center gap-2.5">
                    <Mail size={15} className="shrink-0 text-[#e5007d]" />
                    {settings.email}
                  </a>
                )}
                {settings.address && (
                  <p className="flex items-center gap-2.5">
                    <MapPin size={15} className="shrink-0 text-[#00bfe0]" />
                    {settings.address}
                  </p>
                )}
                <p className="flex items-center gap-2.5">
                  <Clock size={15} className="shrink-0 text-[#fbb417]" />
                  {hours}
                </p>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
