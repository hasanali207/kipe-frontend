// Small building blocks shared by the public sections.
// KIPE O-TIME design: "Ops control center" — navy panels, logo pill shapes,
// amber / magenta / cyan tri-color system.
import type { ReactNode } from "react";

/**
 * Text from the dashboard where *words between stars* are highlighted:
 *   "Everything your cargo needs, *on time*"
 */
export function Highlight({
  text,
  className = "bg-gradient-to-r from-[#e5007d] to-[#00bfe0] bg-clip-text text-transparent",
}: {
  text: string;
  className?: string;
}) {
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean);

  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("*") && part.endsWith("*") ? (
          <span key={index} className={className}>
            {part.slice(1, -1)}
          </span>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

/** Three brand dots (amber, magenta, cyan) */
export function TriDots({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`} aria-hidden="true">
      <span className="h-2 w-2 rounded-full bg-[#fbb417]" />
      <span className="h-2 w-2 rounded-full bg-[#e5007d]" />
      <span className="h-2 w-2 rounded-full bg-[#00bfe0]" />
    </span>
  );
}

/** Thin amber → magenta → cyan line */
export function TriBar({ className = "h-1" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`bg-gradient-to-r from-[#fbb417] via-[#e5007d] to-[#00bfe0] ${className}`}
    />
  );
}

/** "● ● ● OUR SERVICES" label above a heading */
export function Eyebrow({
  children,
  center = false,
  light = false,
}: {
  children: ReactNode;
  center?: boolean;
  light?: boolean;
}) {
  return (
    <div className={`mb-5 flex ${center ? "justify-center" : ""}`}>
      <span
        className={`inline-flex items-center gap-3 rounded-full py-1.5 pl-2.5 pr-4 text-[11px] font-extrabold uppercase tracking-[0.18em] ${
          light
            ? "bg-white/10 text-white ring-1 ring-white/15"
            : "bg-white text-[#0a1a44] shadow-sm ring-1 ring-[#0a1a44]/10"
        }`}
      >
        <TriDots />
        {children}
      </span>
    </div>
  );
}

/** Body text from the dashboard: one paragraph per line, "## " starts a heading. */
export function RichText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const lines = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className={`space-y-4 ${className}`}>
      {lines.map((line, index) =>
        line.startsWith("## ") ? (
          <h2 key={index} className="pt-4 text-xl font-extrabold text-[#0a1a44] first:pt-0">
            {line.slice(3)}
          </h2>
        ) : (
          <p key={index} className="text-base leading-8 text-slate-600">
            {line}
          </p>
        ),
      )}
    </div>
  );
}

/** The two rotated pills of the logo, used as background art */
export function PillShapes({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
      <div className="relative h-full w-full">
        <span className="absolute left-0 top-[18%] h-[38%] w-[82%] -rotate-45 rounded-full bg-gradient-to-r from-[#fbb417] to-[#e5007d] opacity-90" />
        <span className="absolute left-[22%] top-[34%] h-[38%] w-[82%] -rotate-45 rounded-full bg-gradient-to-r from-[#00bfe0] to-[#33d6f0] opacity-90 mix-blend-screen" />
      </div>
    </div>
  );
}

/** Small "live" chip */
export function LiveChip({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full bg-[#00bfe0]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#00bfe0] ${className}`}
    >
      <span className="relative inline-flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00bfe0] opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#00bfe0]" />
      </span>
      {children}
    </span>
  );
}

/** Navy page header used on the inner public pages (about, services, contact ...) */
export function PageHero({
  eyebrow,
  title,
  text,
  image,
  children,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  image?: string | null;
  children?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-[#0a1a44]">
      {image && (
        <div
          className="absolute inset-0 -z-20 bg-cover bg-center opacity-35"
          style={{ backgroundImage: `url('${image}')` }}
          aria-hidden="true"
        />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0a1a44] via-[#0a1a44]/90 to-[#0a1a44]/40" />
      <PillShapes className="-right-24 -top-10 -z-10 h-[420px] w-[420px] opacity-25 blur-[2px] sm:opacity-40" />
      <div className="pointer-events-none absolute -bottom-32 left-1/4 -z-10 h-72 w-72 rounded-full bg-[#e5007d]/25 blur-[110px]" />

      <div className="relative mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
        <div className="max-w-3xl">
          {eyebrow && <Eyebrow light>{eyebrow}</Eyebrow>}
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            <Highlight
              text={title}
              className="bg-gradient-to-r from-[#fbb417] via-[#ff4fa3] to-[#00bfe0] bg-clip-text text-transparent"
            />
          </h1>
          {text && (
            <p className="mt-5 max-w-2xl text-base leading-8 text-white/75 sm:text-lg">{text}</p>
          )}
          {children}
        </div>
      </div>

      <TriBar />
    </section>
  );
}
