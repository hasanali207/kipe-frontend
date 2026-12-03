"use client";

import WebsiteIcon from "@/components/website/WebsiteIcon";
import { useSection } from "@/components/website/WebsiteProvider";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  PackageSearch,
  Plane,
  Ship,
  Warehouse,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang } from "./LanguageProvider";
import { LiveChip, PillShapes, TriBar } from "./parts";

// ========================================
// HERO ("Ops control center") + 3 CARDS
// Slides:  Dashboard → Website → Home → Hero slider
// Cards:   Dashboard → Website → Home → Cards under the slider
// A slide without a photo shows the built-in KIPE O-TIME illustration.
// ========================================

const SLIDE_TIME = 6000;
const FALLBACK_IMAGES = [
  "/images/kipe/port.svg",
  "/images/kipe/network.svg",
  "/images/kipe/hub.svg",
];

export default function HeroSection() {
  const { t } = useLang();
  const hero = useSection("home.hero");
  const highlights = useSection("home.highlights");

  const slides = hero
    .items([
      {
        title: t("Ocean Shipping", "Transport Maritime"),
        text: t(
          "FCL and LCL, door-to-door or port-to-door, between China, Europe and Guinea.",
          "FCL et LCL, porte-à-porte ou port-à-porte, entre la Chine, l'Europe et la Guinée.",
        ),
        imageUrl: "/images/kipe/port.svg",
      },
      {
        title: t("Air Freight", "Fret Aérien"),
        text: t(
          "Leading airlines and a global network for reliable, cost-effective delivery.",
          "Des compagnies leaders et un réseau mondial pour une livraison fiable et économique.",
        ),
        imageUrl: "/images/kipe/network.svg",
      },
      {
        title: t("Logistics & Warehousing", "Logistique & Entreposage"),
        text: t(
          "Our own warehouses in the main ports of Guinea: Kaloum, Kipe.",
          "Nos propres entrepôts dans les principaux ports de Guinée : Kaloum, Kipe.",
        ),
        imageUrl: "/images/kipe/hub.svg",
      },
    ])
    .filter((slide) => slide.title);

  const cards = highlights.items([
    {
      icon: "Ship",
      title: t("Ocean Shipping", "Transport Maritime"),
      text: t(
        "Contract rates with major shipping lines, FCL and LCL.",
        "Tarifs contractuels avec les grandes compagnies, FCL et LCL.",
      ),
      url: "/services/sea-freight",
    },
    {
      icon: "Plane",
      title: t("Air Freight", "Fret Aérien"),
      text: t(
        "Direct and consolidated services with tracking and tracing.",
        "Services directs et groupés avec suivi et traçabilité.",
      ),
      url: "/services/air-freight",
    },
    {
      icon: "ShoppingCart",
      title: t("Central Purchasing", "Centrale d'Achat"),
      text: t(
        "Access products from around the world, even the hardest to find.",
        "Accédez aux produits du monde entier, même les plus difficiles à trouver.",
      ),
      url: "/purchase",
    },
  ]);

  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = slides.length;
  const active = count ? current % count : 0;

  const go = (index: number) => count && setCurrent((index + count) % count);

  useEffect(() => {
    if (paused || count < 2) return;

    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion) return;

    const timer = setInterval(
      () => setCurrent((prev) => (prev + 1) % count),
      SLIDE_TIME,
    );
    return () => clearInterval(timer);
  }, [paused, count]);

  if (hero.hidden && (highlights.hidden || !cards.length)) return null;

  const slide = slides[active];
  const showCards = !highlights.hidden && cards.length > 0;

  const board = [
    { icon: Ship, label: t("Booked", "Réservé"), color: "bg-[#fbb417]", width: "w-1/3" },
    { icon: Plane, label: t("In transit", "En transit"), color: "bg-[#e5007d]", width: "w-2/3" },
    { icon: Warehouse, label: t("Delivered", "Livré"), color: "bg-[#00bfe0]", width: "w-full" },
  ];

  return (
    <section className="relative w-full bg-[#f7f5fb]">
      {!hero.hidden && slide && (
        <div
          className="relative isolate overflow-hidden bg-[#0a1a44]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          aria-roledescription="carousel"
        >
          <PillShapes className="-left-40 -top-20 -z-10 h-[520px] w-[520px] opacity-20 blur-sm" />
          <div className="pointer-events-none absolute -right-20 top-1/3 -z-10 h-96 w-96 rounded-full bg-[#00bfe0]/20 blur-[120px]" />
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] bg-[size:22px_22px]" />

          <div
            className={`mx-auto grid max-w-[1400px] items-center gap-12 px-5 pt-14 sm:px-8 lg:grid-cols-[1fr_1fr] lg:gap-14 lg:px-10 lg:pt-20 ${
              showCards ? "pb-40" : "pb-16"
            }`}
          >
            {/* Text */}
            <div className="max-w-2xl">
              <LiveChip>
                {hero.text("subtitle", "KIPE O-TIME · International Logistics")}
              </LiveChip>

              <h1
                key={`title-${active}`}
                className="mt-6 animate-[heroIn_0.7s_ease-out] text-4xl font-extrabold leading-[1.04] tracking-tight text-white sm:text-6xl lg:text-7xl"
              >
                {slide.title}
              </h1>

              {slide.text && (
                <p
                  key={`text-${active}`}
                  className="mt-6 max-w-xl animate-[heroIn_0.9s_ease-out] text-base leading-8 text-white/75 sm:text-lg"
                >
                  {slide.text}
                </p>
              )}

              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  href={hero.text("buttonUrl", "/contact")}
                  className="inline-flex items-center gap-2 rounded-full bg-[#e5007d] px-7 py-4 text-sm font-extrabold uppercase tracking-wide text-white shadow-[0_12px_30px_rgba(229,0,125,0.4)] transition duration-300 hover:-translate-y-1 hover:bg-[#ff1a8f]"
                >
                  {hero.text("buttonText", t("Contact Us", "Contactez-nous"))}
                  <ArrowRight size={16} />
                </Link>

                <Link
                  href="/tracking"
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 px-7 py-4 text-sm font-extrabold uppercase tracking-wide text-white ring-1 ring-white/25 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:bg-white hover:text-[#0a1a44]"
                >
                  <PackageSearch size={17} />
                  {t("Track a Shipment", "Suivre une expédition")}
                </Link>
              </div>

              {count > 1 && (
                <div className="mt-10 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => go(active - 1)}
                    aria-label={t("Previous slide", "Diapositive précédente")}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition hover:bg-white hover:text-[#0a1a44]"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <div className="flex flex-wrap gap-1.5 rounded-full bg-white/5 p-1 ring-1 ring-white/10">
                    {slides.map((item, index) => (
                      <button
                        key={`${item.title}-dot-${index}`}
                        type="button"
                        onClick={() => go(index)}
                        aria-label={`${t("Slide", "Diapositive")} ${index + 1}`}
                        aria-current={index === active}
                        className={`relative overflow-hidden rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                          index === active ? "bg-white text-[#0a1a44]" : "text-white/60 hover:text-white"
                        }`}
                      >
                        <span className="hidden sm:inline">{String(index + 1).padStart(2, "0")} · </span>
                        <span className="sm:hidden">{index + 1}</span>
                        <span className="hidden max-w-[120px] truncate align-bottom sm:inline-block">
                          {item.title}
                        </span>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => go(active + 1)}
                    aria-label={t("Next slide", "Diapositive suivante")}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition hover:bg-white hover:text-[#0a1a44]"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </div>

            {/* Screen + ops board */}
            <div className="relative">
              <div className="relative overflow-hidden rounded-[32px] bg-[#071233] shadow-[0_40px_90px_rgba(0,0,0,0.45)] ring-1 ring-white/10">
                <div className="relative aspect-[4/3.2]">
                  {slides.map((item, index) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${item.title}-${index}`}
                      src={item.imageUrl || FALLBACK_IMAGES[index % FALLBACK_IMAGES.length]}
                      alt=""
                      aria-hidden={index !== active}
                      className={`absolute inset-0 h-full w-full object-cover transition-all duration-[1200ms] ease-out ${
                        index === active ? "scale-100 opacity-100" : "scale-105 opacity-0"
                      }`}
                    />
                  ))}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071233]/80 via-transparent to-transparent" />
                </div>
                <TriBar className="h-1.5" />
              </div>

              <div className="absolute -bottom-10 left-8 hidden w-[340px] rounded-3xl bg-white p-5 shadow-[0_25px_60px_rgba(10,26,68,0.35)] sm:block">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0a1a44]">
                    {t("Operations", "Opérations")}
                  </p>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-600">
                    {t("On time", "À l'heure")}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {board.map(({ icon: Icon, label, color, width }) => (
                    <div key={label} className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f7f5fb] text-[#0a1a44]">
                        <Icon size={15} />
                      </span>
                      <div className="flex-1">
                        <p className="text-xs font-bold text-[#0a1a44]">{label}</p>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div className={`h-full rounded-full ${color} ${width}`} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="absolute -right-2 -top-4 hidden rounded-full bg-[#fbb417] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#0a1a44] shadow-xl sm:block lg:-right-5">
                China · EU → Guinée
              </div>
            </div>
          </div>
        </div>
      )}

      {showCards && (
        <div
          className={`relative z-20 mx-auto max-w-[1400px] px-5 pb-16 sm:px-8 lg:px-10 ${
            hero.hidden ? "pt-16" : "-mt-24"
          }`}
        >
          <div className="grid gap-5 md:grid-cols-3">
            {cards.map((card, index) => {
              const accent = ["#fbb417", "#e5007d", "#00bfe0"][index % 3];

              return (
                <Link
                  key={`${card.title}-${index}`}
                  href={card.url || "/services"}
                  className="group relative flex flex-col overflow-hidden rounded-[28px] bg-white p-7 shadow-[0_20px_60px_rgba(10,26,68,0.12)] ring-1 ring-[#0a1a44]/5 transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_30px_70px_rgba(10,26,68,0.2)] sm:p-8"
                >
                  <span
                    className="absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-15 transition-transform duration-500 group-hover:scale-150"
                    style={{ backgroundColor: accent }}
                  />

                  <div
                    className="relative flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg"
                    style={{ backgroundColor: accent }}
                  >
                    <WebsiteIcon name={card.icon} size={26} strokeWidth={1.8} />
                  </div>

                  <h2 className="relative mt-6 text-xl font-extrabold text-[#0a1a44]">{card.title}</h2>
                  {card.text && (
                    <p className="relative mt-2 flex-1 text-sm leading-7 text-slate-500">{card.text}</p>
                  )}

                  <span className="relative mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-[#f7f5fb] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#0a1a44] transition-all duration-300 group-hover:gap-3 group-hover:bg-[#0a1a44] group-hover:text-white">
                    {t("Learn More", "En savoir plus")}
                    <ArrowRight size={14} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <style>{`@keyframes heroIn{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </section>
  );
}
