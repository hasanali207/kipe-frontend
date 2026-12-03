// =====================================================================
// Which dashboard pages each role may open.
// Must match `enum UserRole` in prisma/schema.prisma and the backend file
// modules/rbac/roles.ts. This only hides pages: the backend `auth()` on each
// route is what really protects the data.
// The menu (components/dashboard/menu.ts) is filtered with canOpen() too.
// =====================================================================

export type UserRole =
  | "OWNER"
  | "ADMIN"
  | "BRANCH_STAFF"
  | "DELIVERY_STAFF"
  | "ACCOUNTANT"
  | "CUSTOMER";

export const DASHBOARD_BASE = "/dashboard";

export const ROLES: UserRole[] = [
  "OWNER",
  "ADMIN",
  "BRANCH_STAFF",
  "DELIVERY_STAFF",
  "ACCOUNTANT",
  "CUSTOMER",
];

export const ROLE_LABEL: Record<UserRole, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  BRANCH_STAFF: "Branch Staff",
  DELIVERY_STAFF: "Driver",
  ACCOUNTANT: "Accountant",
  CUSTOMER: "Customer",
};

export const ROLE_LABEL_FR: Record<UserRole, string> = {
  OWNER: "Propriétaire",
  ADMIN: "Administrateur",
  BRANCH_STAFF: "Agent d'agence",
  DELIVERY_STAFF: "Livreur",
  ACCOUNTANT: "Comptable",
  CUSTOMER: "Client",
};

export const ROLE_DESCRIPTION: Record<UserRole, [en: string, fr: string]> = {
  OWNER: [
    "Everything, including owner accounts, company settings and data clean-up.",
    "Tout, y compris les comptes propriétaires, les paramètres et le nettoyage des données.",
  ],
  ADMIN: [
    "Runs the company: every page except managing owner accounts.",
    "Gère l'entreprise : toutes les pages sauf la gestion des propriétaires.",
  ],
  BRANCH_STAFF: [
    "Counter and warehouse: books, scans, moves, delivers and takes payments for their branch.",
    "Guichet et entrepôt : réserve, scanne, transfère, livre et encaisse pour son agence.",
  ],
  DELIVERY_STAFF: [
    "Driver: only the deliveries assigned to them, with proof of delivery, and the scan screen.",
    "Livreur : uniquement ses livraisons, avec preuve de livraison, et l'écran de scan.",
  ],
  ACCOUNTANT: [
    "Finance: charges, invoices, payments and reports for every branch; reads shipments and customers.",
    "Finance : frais, factures, paiements et rapports de toutes les agences ; consulte expéditions et clients.",
  ],
  CUSTOMER: [
    "Customer portal: their own shipments, invoices and payments (read only).",
    "Portail client : ses propres expéditions, factures et paiements (lecture seule).",
  ],
};

// First page after login (and where a blocked page sends you back to)
export const ROLE_HOME: Record<UserRole, string> = {
  OWNER: `${DASHBOARD_BASE}/overview`,
  ADMIN: `${DASHBOARD_BASE}/overview`,
  BRANCH_STAFF: `${DASHBOARD_BASE}/overview`,
  DELIVERY_STAFF: `${DASHBOARD_BASE}/deliveries`,
  ACCOUNTANT: `${DASHBOARD_BASE}/overview`,
  CUSTOMER: `${DASHBOARD_BASE}/shipments`,
};

type Rule = {
  // section names right after /dashboard ("shipments", "scan" ...); "*" = all
  allow: string[];
  // may open .../create and .../[id]/edit pages
  canEdit: boolean | string[];
};

const RULES: Record<UserRole, Rule> = {
  OWNER: { allow: ["*"], canEdit: true },
  ADMIN: { allow: ["*"], canEdit: true },

  // counter + warehouse: book, scan, move, deliver, take payment
  BRANCH_STAFF: {
    allow: [
      "overview",
      "shipments",
      "tracking-events",
      "scan",
      "packages",
      "transfers",
      "deliveries",
      "customers",
      "quotes",
      "invoices",
      "payments",
      "charges",
      "sync",
      "profile",
    ],
    canEdit: true,
  },

  // driver: own deliveries (can update one to record the attempt / proof of delivery)
  DELIVERY_STAFF: {
    allow: ["deliveries", "scan", "sync", "profile"],
    canEdit: ["deliveries"],
  },

  // finance: money pages for every branch, reads shipments and customers
  ACCOUNTANT: {
    allow: [
      "overview",
      "reports",
      "charges",
      "invoices",
      "payments",
      "shipments",
      "customers",
      "quotes",
      "sync",
      "profile",
    ],
    canEdit: ["charges", "invoices", "payments"],
  },

  // customer portal: read only
  CUSTOMER: {
    allow: ["shipments", "invoices", "payments", "profile"],
    canEdit: false,
  },
};

export const isKnownRole = (role: unknown): role is UserRole =>
  typeof role === "string" && role in RULES;

export const homeFor = (role: unknown) =>
  isKnownRole(role) ? ROLE_HOME[role] : "/login";

export const roleLabel = (role: unknown, lang: "en" | "fr" = "fr") =>
  isKnownRole(role)
    ? lang === "fr"
      ? ROLE_LABEL_FR[role]
      : ROLE_LABEL[role]
    : String(role ?? "");

/** May this role see the page of a section at all (menu + page guard)? */
export const canSee = (role: UserRole, section: string) => {
  const rule = RULES[role];
  return rule.allow.includes("*") || rule.allow.includes(section);
};

/** May this role open the create / edit pages of a section? */
export const canEditSection = (role: UserRole, section: string) => {
  const rule = RULES[role];
  if (!canSee(role, section)) return false;
  return (
    rule.canEdit === true ||
    (Array.isArray(rule.canEdit) && rule.canEdit.includes(section))
  );
};

// Pages outside /dashboard inside the dashboard layout (change password, logout) are open to every role.
export const canOpen = (role: UserRole, pathname: string) => {
  if (!pathname.startsWith(DASHBOARD_BASE)) return true;

  const parts = pathname
    .slice(DASHBOARD_BASE.length)
    .split("/")
    .filter(Boolean);
  const section = parts[0];

  // bare /dashboard redirects to the role's home page
  if (!section) return true;

  if (!canSee(role, section)) return false;

  const isEditPage = parts.includes("create") || parts.includes("edit");
  if (!isEditPage) return true;

  return canEditSection(role, section);
};
