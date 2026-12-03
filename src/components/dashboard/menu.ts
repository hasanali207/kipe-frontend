// =====================================================================
// Dashboard menu. Every link is shown only to the roles that may open it
// (canSee in app/(WithdashBoardLayOut)/roleAccess.ts), so there is one list
// for everybody.
// =====================================================================

import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ClipboardCheck,
  CloudUpload,
  CreditCard,
  FileText,
  Globe,
  History,
  LayoutDashboard,
  ListChecks,
  Mail,
  MapPin,
  MessageSquareQuote,
  Package,
  Receipt,
  ScanLine,
  Settings,
  ShieldCheck,
  Tags,
  Truck,
  UserCog,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

export type MenuLink = {
  /** section name right after /dashboard, used for role checks */
  section: string;
  href: string;
  label: [en: string, fr: string];
  icon: LucideIcon;
  /** key of a live counter shown as a badge (see SideBar) */
  badge?: "quotes" | "accountRequests" | "outbox";
};

export type MenuGroup = {
  label: [en: string, fr: string];
  links: MenuLink[];
};

export const MENU: MenuGroup[] = [
  {
    label: ["Overview", "Vue d'ensemble"],
    links: [
      {
        section: "overview",
        href: "/dashboard/overview",
        label: ["Dashboard", "Tableau de bord"],
        icon: LayoutDashboard,
      },
      {
        section: "reports",
        href: "/dashboard/reports",
        label: ["Reports", "Rapports"],
        icon: BarChart3,
      },
    ],
  },
  {
    label: ["Operations", "Opérations"],
    links: [
      {
        section: "shipments",
        href: "/dashboard/shipments",
        label: ["Shipments", "Expéditions"],
        icon: Package,
      },
      {
        section: "scan",
        href: "/dashboard/scan",
        label: ["Scan", "Scanner"],
        icon: ScanLine,
      },
      {
        section: "packages",
        href: "/dashboard/packages",
        label: ["Packages", "Colis"],
        icon: Boxes,
      },
      {
        section: "transfers",
        href: "/dashboard/transfers",
        label: ["Transfers", "Transferts"],
        icon: ArrowLeftRight,
      },
      {
        section: "deliveries",
        href: "/dashboard/deliveries",
        label: ["Deliveries", "Livraisons"],
        icon: Truck,
      },
      {
        section: "tracking-events",
        href: "/dashboard/tracking-events",
        label: ["Tracking events", "Événements de suivi"],
        icon: MapPin,
      },
      {
        section: "sync",
        href: "/dashboard/sync",
        label: ["Waiting to sync", "En attente d'envoi"],
        icon: CloudUpload,
        badge: "outbox",
      },
    ],
  },
  {
    label: ["Sales & Customers", "Ventes & Clients"],
    links: [
      {
        section: "quotes",
        href: "/dashboard/quotes",
        label: ["Quote requests", "Demandes de cotation"],
        icon: MessageSquareQuote,
        badge: "quotes",
      },
      {
        section: "customers",
        href: "/dashboard/customers",
        label: ["Customers", "Clients"],
        icon: Users,
      },
      {
        section: "account-requests",
        href: "/dashboard/account-requests",
        label: ["Account requests", "Demandes de compte"],
        icon: ClipboardCheck,
        badge: "accountRequests",
      },
    ],
  },
  {
    label: ["Finance", "Finance"],
    links: [
      {
        section: "charges",
        href: "/dashboard/charges",
        label: ["Charges", "Frais"],
        icon: Receipt,
      },
      {
        section: "invoices",
        href: "/dashboard/invoices",
        label: ["Invoices", "Factures"],
        icon: FileText,
      },
      {
        section: "payments",
        href: "/dashboard/payments",
        label: ["Payments", "Paiements"],
        icon: CreditCard,
      },
    ],
  },
  {
    label: ["Communication", "Communication"],
    links: [
      {
        section: "notifications",
        href: "/dashboard/notifications",
        label: ["Notifications", "Notifications"],
        icon: Bell,
      },
      {
        section: "notification-templates",
        href: "/dashboard/notification-templates",
        label: ["Message templates", "Modèles de messages"],
        icon: Mail,
      },
      {
        section: "website",
        href: "/dashboard/website",
        label: ["Website", "Site web"],
        icon: Globe,
      },
    ],
  },
  {
    label: ["Setup", "Configuration"],
    links: [
      {
        section: "branches",
        href: "/dashboard/branches",
        label: ["Branches & hubs", "Agences"],
        icon: Building2,
      },
      {
        section: "warehouse-locations",
        href: "/dashboard/warehouse-locations",
        label: ["Warehouse", "Entrepôt"],
        icon: Warehouse,
      },
      {
        section: "service-types",
        href: "/dashboard/service-types",
        label: ["Services & pricing", "Services & tarifs"],
        icon: Tags,
      },
      {
        section: "settings",
        href: "/dashboard/settings/statuses",
        label: ["Shipment statuses", "Statuts"],
        icon: ListChecks,
      },
      {
        section: "settings",
        href: "/dashboard/settings/company",
        label: ["Company settings", "Paramètres"],
        icon: Settings,
      },
    ],
  },
  {
    label: ["Administration", "Administration"],
    links: [
      {
        section: "users",
        href: "/dashboard/users",
        label: ["Users", "Utilisateurs"],
        icon: UserCog,
      },
      {
        section: "roles",
        href: "/dashboard/roles",
        label: ["Roles & access", "Rôles & accès"],
        icon: ShieldCheck,
      },
      {
        section: "audit-logs",
        href: "/dashboard/audit-logs",
        label: ["Audit log", "Journal d'audit"],
        icon: History,
      },
    ],
  },
];
