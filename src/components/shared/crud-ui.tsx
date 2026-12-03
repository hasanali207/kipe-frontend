"use client";

import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Pencil,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLang } from "../Homepages/LanguageProvider";

// ==========================================================
// TYPES + HELPERS (shared by every CRUD module)
// ==========================================================

export type Meta = { page: number; limit: number; total: number };

/** Rows per page choices shown in every table footer. */
export const PAGE_SIZES = [10, 20, 50, 100];

export const emptyMeta = (limit = 10): Meta => ({ page: 1, limit, total: 0 });

export const unwrapList = (response: any): any[] => {
  const data = response?.data?.data;
  return Array.isArray(data) ? data : [];
};

export const unwrapMeta = (
  response: any,
  page: number,
  limit: number,
): Meta => {
  const meta = response?.data?.meta;

  return {
    page: Number(meta?.page ?? page),
    limit: Number(meta?.limit ?? limit),
    total: Number(meta?.total ?? unwrapList(response).length),
  };
};

export const formatDate = (date?: string | null) => {
  if (!date) return "—";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

export const errorMessage = (error: any, fallback: string) =>
  error?.response?.data?.message || error?.message || fallback;

export function useDebounce<T>(value: T, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

const getPageNumbers = (
  current: number,
  total: number,
): (number | string)[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages: (number | string)[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("…start");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("…end");

  pages.push(total);

  return pages;
};

// ==========================================================
// ROUTING HELPERS
// ==========================================================

/**
 * Every role uses the same /dashboard/... pages (roleAccess.ts decides who may
 * open which), so a path stays as it is. Kept as a hook so the list and form
 * components do not need to change if per-role prefixes come back.
 */
export function useDashboardPath(path: string) {
  return path;
}

/** Turns any "/dashboard/..." link into the link of the signed-in role. */
export function useDashboardLink() {
  const base = useDashboardPath("/dashboard");

  return useCallback(
    (path: string) =>
      path === "/dashboard" || path.startsWith("/dashboard/")
        ? `${base}${path.slice("/dashboard".length)}`
        : path,
    [base],
  );
}

/**
 * Client-side paging for short lists that the API returns in one piece
 * (status settings, notification templates).
 */
export function usePaged<T>(items: T[], initialLimit = 10) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(initialLimit);

  const totalPages = Math.max(1, Math.ceil(items.length / limit));
  const current = Math.min(page, totalPages);

  const rows = useMemo(
    () => items.slice((current - 1) * limit, current * limit),
    [items, current, limit],
  );

  return {
    rows,
    meta: { page: current, limit, total: items.length } as Meta,
    setPage,
    setLimit: (value: number) => {
      setLimit(value);
      setPage(1);
    },
  };
}

/** Props shared by every create / edit form. */
export type CrudFormProps = {
  mode: "create" | "edit";
  /** Rendered above a list: no page wrapper, no redirect after saving. */
  embedded?: boolean;
  /** Called after a successful save when the form is embedded. */
  onSuccess?: () => void | Promise<void>;
};

/**
 * Router for forms. On its own page a form redirects after saving.
 * Embedded above a list it stays on the page and tells the list to reload.
 */
export function useFormRouter(
  embedded?: boolean,
  onSuccess?: () => void | Promise<void>,
) {
  const router = useRouter();
  const callback = useRef(onSuccess);
  callback.current = onSuccess;

  return useMemo(() => {
    if (!embedded) return router;

    const done = () => {
      void callback.current?.();
    };

    return { ...router, push: done, replace: done } as typeof router;
  }, [embedded, router]);
}

// ==========================================================
// CLASS NAMES
// ==========================================================

export const pageClass =
  "min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7 print:bg-white print:p-0";

export const cardClass =
  "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_24px_rgba(15,23,42,0.045)] sm:p-7";

export const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-normal text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";

export const buttonClass =
  "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryButton =
  "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

export const dangerButton =
  "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-rose-600 px-4 text-sm font-bold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50";

export const smallButton =
  "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-transparent px-3 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50";

/** Form body when it sits inside <FormShell> (the shell is already a card). */
export const formClass = "w-full";

/** Four fields per row on desktop, like the Branch form. */
export const formGridClass =
  "grid w-full grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2 xl:grid-cols-4";

/** Sub-section inside a long form (shipment, invoice, company settings). */
export const sectionClass =
  "rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5";

export const formFooterClass =
  "mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-end";

export const formLoadingClass =
  "flex min-h-40 items-center justify-center gap-3 text-sm font-medium text-slate-500";

export const tableWrapClass =
  "overflow-x-auto rounded-xl border border-slate-200";

export const theadRowClass =
  "bg-[#F1F5FB] text-left text-[11px] font-bold uppercase tracking-wider text-slate-500";

export const rowClass = "group transition-colors hover:bg-blue-50/50";

// Hero buttons: whatever is passed in "actions" is shown as a glass button.
const heroActionsClass =
  "flex flex-wrap items-center gap-2 print:hidden " +
  "[&>a]:h-11 [&>a]:rounded-xl [&>a]:border [&>a]:border-white/20 [&>a]:bg-white/10 [&>a]:bg-none [&>a]:px-4 [&>a]:text-sm [&>a]:font-semibold [&>a]:text-white [&>a]:shadow-none [&>a:hover]:border-white/30 [&>a:hover]:bg-white/20 [&>a:hover]:text-white " +
  "[&>button]:h-11 [&>button]:rounded-xl [&>button]:border [&>button]:border-white/20 [&>button]:bg-white/10 [&>button]:bg-none [&>button]:px-4 [&>button]:text-sm [&>button]:font-semibold [&>button]:text-white [&>button]:shadow-none [&>button:hover]:border-white/30 [&>button:hover]:bg-white/20 [&>button:hover]:text-white";

const heroGradient =
  "bg-gradient-to-r from-[#142D5B] via-[#1D4380] to-[#2563A6]";

// ==========================================================
// PAGE HEADER (gradient hero, same look as Branches & Hubs)
// ==========================================================

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  icon,
  stat,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  icon?: ReactNode;
  /** Optional number tile, e.g. { label: "Total", value: 120 }. */
  stat?: { label: string; value: ReactNode };
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl ${heroGradient} p-5 shadow-lg shadow-blue-900/10 sm:p-7 print:hidden`}
    >
      <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
      <div className="pointer-events-none absolute -bottom-24 right-40 h-52 w-52 rounded-full bg-white/5 blur-2xl" />

      <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <div className="mb-3 flex items-center gap-2 text-blue-100">
            {icon ?? <span className="h-1.5 w-1.5 rounded-full bg-blue-200" />}
            <span className="text-xs font-semibold uppercase tracking-[0.18em]">
              {eyebrow}
            </span>
          </div>

          <h1 className="break-words text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {title}
          </h1>

          {subtitle && (
            <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100/80">
              {subtitle}
            </p>
          )}
        </div>

        {(actions || stat) && (
          <div className="flex flex-wrap items-center gap-3">
            {stat && (
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-md">
                <p className="text-xs text-blue-100">{stat.label}</p>
                <p className="mt-0.5 text-2xl font-bold leading-7 text-white">
                  {stat.value}
                </p>
              </div>
            )}

            {actions && <div className={heroActionsClass}>{actions}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================================
// FORM SHELL (same look as "Create New Branch")
// ==========================================================

export function FormShell({
  embedded = false,
  mode,
  eyebrow,
  title,
  subtitle,
  actions,
  defaultOpen = true,
  children,
}: {
  /** true = shown above a list (collapsible, no page wrapper). */
  embedded?: boolean;
  mode?: "create" | "edit";
  eyebrow: string;
  title: string;
  subtitle?: string;
  /** "Back to list" link etc. Hidden when embedded. */
  actions?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(defaultOpen);
  const visible = embedded ? open : true;

  const card = (
    <section
      className={`w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.045)] ${
        embedded ? "" : "mx-auto max-w-7xl"
      }`}
    >
      <div
        className={`relative overflow-hidden ${heroGradient} px-5 py-5 sm:px-7`}
      >
        <div className="pointer-events-none absolute -right-10 -top-20 h-48 w-48 rounded-full border-[28px] border-white/5" />

        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white">
              {mode === "edit" ? <Pencil size={21} /> : <Plus size={24} />}
            </div>

            <div className="min-w-0">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-100">
                {eyebrow}
              </p>
              <h2 className="break-words text-xl font-bold text-white">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-1 text-xs leading-5 text-blue-100/80">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {embedded ? (
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-expanded={open}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <ChevronDown
                size={16}
                className={`transition-transform ${open ? "rotate-180" : ""}`}
              />
              {open ? t("Hide form", "Masquer") : t("Show form", "Afficher")}
            </button>
          ) : (
            actions && <div className={heroActionsClass}>{actions}</div>
          )}
        </div>
      </div>

      {visible && <div className="p-5 sm:p-7">{children}</div>}
    </section>
  );

  if (embedded) return card;

  return <div className={pageClass}>{card}</div>;
}

/** Small "blue bar + title" heading used inside forms and cards. */
export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 flex items-center gap-2 border-b border-slate-100 pb-3">
      <div className="h-5 w-1 rounded-full bg-blue-600" />
      <h3 className="text-sm font-bold text-slate-800">{children}</h3>
    </div>
  );
}

// ==========================================================
// SMALL COMPONENTS
// ==========================================================

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold text-slate-700">
      {label}
      {children}
      {hint && (
        <span className="mt-1.5 block text-xs font-normal leading-5 text-slate-400">
          {hint}
        </span>
      )}
    </label>
  );
}

export function ActiveBadge({ active }: { active: boolean }) {
  const { t } = useLang();

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
        active
          ? "border-emerald-100 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-50 text-slate-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`}
      />
      {active ? t("Active", "Actif") : t("Inactive", "Inactif")}
    </span>
  );
}

// ==========================================================
// PAGINATION (10 / 20 / 50 / 100 rows, first / last, page numbers)
// ==========================================================

const pageButton =
  "flex h-9 min-w-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-600";

export function Pagination({
  meta,
  onPageChange,
  onLimitChange,
  disabled,
}: {
  meta: Meta;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  disabled?: boolean;
}) {
  const { t } = useLang();

  const limit = Math.max(1, meta.limit);
  const totalPages = Math.max(1, Math.ceil(meta.total / limit));
  const page = Math.min(Math.max(1, meta.page), totalPages);
  const from = meta.total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, meta.total);

  // keep a custom size (e.g. from the URL) selectable
  const sizes = PAGE_SIZES.includes(limit)
    ? PAGE_SIZES
    : [...PAGE_SIZES, limit].sort((a, b) => a - b);

  return (
    <div className="mt-5 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-5 lg:flex-row print:hidden">
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500">
        <label className="flex items-center gap-2">
          <span className="font-medium">
            {t("Rows per page", "Lignes par page")}
          </span>
          <select
            className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-2 text-xs font-bold text-slate-700 outline-none transition hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            value={limit}
            disabled={disabled}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            aria-label={t("Rows per page", "Lignes par page")}
          >
            {sizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <span>
          {t("Showing", "Affichage")}{" "}
          <strong className="font-bold text-slate-700">{from}</strong>{" "}
          {t("to", "à")}{" "}
          <strong className="font-bold text-slate-700">{to}</strong>{" "}
          {t("of", "sur")}{" "}
          <strong className="font-bold text-slate-700">
            {meta.total.toLocaleString()}
          </strong>
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          className={pageButton}
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(1)}
          title={t("First page", "Première page")}
          aria-label={t("First page", "Première page")}
        >
          <ChevronsLeft size={16} />
        </button>

        <button
          type="button"
          className={pageButton}
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
          title={t("Previous page", "Page précédente")}
          aria-label={t("Previous page", "Page précédente")}
        >
          <ChevronLeft size={16} />
        </button>

        {getPageNumbers(page, totalPages).map((item) =>
          typeof item === "string" ? (
            <span key={item} className="px-1 text-slate-400">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              disabled={disabled}
              onClick={() => onPageChange(item)}
              aria-current={item === page ? "page" : undefined}
              className={
                item === page
                  ? "flex h-9 min-w-9 items-center justify-center rounded-lg bg-blue-600 px-3 text-xs font-bold text-white shadow-md shadow-blue-600/20"
                  : pageButton
              }
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          className={pageButton}
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          title={t("Next page", "Page suivante")}
          aria-label={t("Next page", "Page suivante")}
        >
          <ChevronRight size={16} />
        </button>

        <button
          type="button"
          className={pageButton}
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(totalPages)}
          title={t("Last page", "Dernière page")}
          aria-label={t("Last page", "Dernière page")}
        >
          <ChevronsRight size={16} />
        </button>
      </div>
    </div>
  );
}

// ==========================================================
// MODALS
// ==========================================================

export function Modal({
  title,
  children,
  onClose,
  size = "md",
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  /** md = small dialog, lg / xl = wider (forms with two columns) */
  size?: "md" | "lg" | "xl";
}) {
  const { t } = useLang();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl ${
          size === "xl" ? "max-w-3xl" : size === "lg" ? "max-w-2xl" : "max-w-lg"
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex min-w-0 items-center gap-2">
            <div className="h-5 w-1 shrink-0 rounded-full bg-blue-600" />
            <h3 className="break-words text-base font-bold text-slate-800">
              {title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label={t("Close", "Fermer")}
          >
            <X size={16} />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  loading,
  tone = "danger",
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
  tone?: "danger" | "primary";
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useLang();
  const danger = tone === "danger";

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="alertdialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                danger ? "bg-rose-50 text-rose-600" : "bg-blue-50 text-blue-600"
              }`}
            >
              <AlertTriangle size={20} />
            </div>
            <h3 className="break-words font-bold text-slate-800">{title}</h3>
          </div>
        </div>

        <div className="px-6 py-5">
          <p className="text-sm leading-6 text-slate-600">{message}</p>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          <button
            type="button"
            className={secondaryButton}
            disabled={loading}
            onClick={onClose}
          >
            {t("Cancel", "Annuler")}
          </button>

          <button
            type="button"
            className={danger ? dangerButton : buttonClass}
            disabled={loading}
            onClick={onConfirm}
          >
            {loading && <RefreshCw size={15} className="animate-spin" />}
            {loading
              ? t("Please wait...", "Veuillez patienter...")
              : (confirmLabel ??
                (danger
                  ? t("Delete", "Supprimer")
                  : t("Confirm", "Confirmer")))}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Replacement for window.confirm():
 *
 *   const { confirm, confirmDialog } = useConfirm();
 *   if (!(await confirm("Activate?"))) return;
 *   ...
 *   {confirmDialog}   // render once in the component
 */
export function useConfirm() {
  const { t } = useLang();
  const [pending, setPending] = useState<{
    message: string;
    resolve: (value: boolean) => void;
  } | null>(null);

  const confirm = useCallback(
    (message: string) =>
      new Promise<boolean>((resolve) => setPending({ message, resolve })),
    [],
  );

  const answer = (value: boolean) => {
    pending?.resolve(value);
    setPending(null);
  };

  const confirmDialog = pending ? (
    <ConfirmDialog
      tone="primary"
      title={t("Please confirm", "Veuillez confirmer")}
      message={pending.message}
      confirmLabel={t("Yes, continue", "Oui, continuer")}
      onConfirm={() => answer(true)}
      onClose={() => answer(false)}
    />
  ) : null;

  return { confirm, confirmDialog };
}
