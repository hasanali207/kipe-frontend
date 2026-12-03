"use client";

// EXAMPLE: how a homepage section reads its content from the dashboard.
// Your own components/Homepages/Hero.tsx keeps its design; only the text / image / links change:
//   1) const hero = useWebsite().section("home.hero");
//   2) if (!hero) return null;                 // hidden in the dashboard
//   3) replace fixed text with hero.title, hero.subtitle, hero.imageUrl ...
import Link from "next/link";
import { useWebsite } from "../WebsiteProvider";

export default function Hero() {
  const { section } = useWebsite();
  const hero = section("home.hero");

  if (!hero) return null;

  return (
    <section className="relative overflow-hidden bg-slate-900 text-white">
      {hero.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={hero.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
      )}

      <div className="relative mx-auto max-w-6xl px-6 py-28">
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">{hero.title}</h1>
        {hero.subtitle && <p className="mt-5 max-w-xl text-lg text-slate-200">{hero.subtitle}</p>}

        {hero.buttonText && hero.buttonUrl && (
          <Link
            href={hero.buttonUrl}
            className="mt-8 inline-block rounded-full bg-[var(--brand)] px-6 py-3 font-semibold text-white hover:opacity-90"
          >
            {hero.buttonText}
          </Link>
        )}

        {!!hero.items?.length && (
          <ul className="mt-10 flex flex-wrap gap-3">
            {hero.items.map((badge, index) => (
              <li key={index} className="rounded-full bg-white/10 px-4 py-1.5 text-sm">
                {badge.title}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
