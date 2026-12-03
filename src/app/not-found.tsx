import Link from "next/link";

// Shown for any unknown address (French + English, works without the API)
export default function NotFound() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f8fc] px-5">
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-sky-100 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-sky-100/70 blur-[100px]" />

      <div className="relative max-w-lg text-center">
        <p className="bg-gradient-to-r from-[#2384c6] to-[#20a9e8] bg-clip-text text-[120px] font-extrabold leading-none tracking-tight text-transparent sm:text-[160px]">
          404
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#123c68] sm:text-3xl">
          Page introuvable <span className="text-slate-300">/</span> Page not
          found
        </h1>
        <p className="mt-4 text-sm leading-7 text-slate-500">
          Cette page n&apos;existe pas ou a été déplacée. This page does not
          exist or has been moved.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center rounded-full bg-gradient-to-r from-[#2384c6] to-[#20a9e8] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/30 transition hover:-translate-y-0.5"
          >
            Accueil / Home
          </Link>
          <Link
            href="/tracking"
            className="inline-flex items-center rounded-full border border-[#2384c6] px-6 py-3 text-sm font-bold text-[#2384c6] transition hover:bg-[#2384c6] hover:text-white"
          >
            Suivre un colis / Track
          </Link>
        </div>
      </div>
    </div>
  );
}
