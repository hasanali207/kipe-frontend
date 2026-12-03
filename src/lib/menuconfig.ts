import {
  ArrowLeftRight,
  Banknote,
  BarChart3,
  Bell,
  Building,
  Building2,
  ClipboardList,
  Contact,
  FileText,
  Globe,
  History,
  Inbox,
  KeyRound,
  LayoutDashboard,
  List,
  LogOut,
  MessageSquareText,
  MoveLeftIcon,
  Package,
  PackageCheck,
  PackagePlus,
  Plus,
  Receipt,
  ReceiptText,
  ScanLine,
  ScrollText,
  Settings,
  Tags,
  TrendingUp,
  Truck,
  User,
  UserCheck,
  Users2,
  Warehouse,
  Workflow,
} from "lucide-react";

import { getDashboardPath } from "./route";

export interface MenuItem {
  name: string;
  icon: any;
  href?: string;
  sub?: MenuItem[];
  protectedPath?: string;
}

// Must match `enum UserRole` in prisma/schema.prisma (what the backend sends after login)
export type UserRole =
  | "OWNER"
  | "ADMIN"
  | "BRANCH_STAFF"
  | "DELIVERY_STAFF"
  | "CUSTOMER";

/* ============================================================
   getMenus(role)

   Plain function, NOT a hook. Call it inside a component's render
   body and pass the role in; it does not read Redux itself.

   Who sees what:
   Page access per role is enforced in app/(WithdashBoardLayOut)/roleAccess.ts;
   keep the two in step.

   - OWNER / ADMIN     everything (operations, billing, reports, setup)
   - BRANCH_STAFF      counter + warehouse work: shipments, scanning,
                       transfers, deliveries, customers, taking payments.
                       No reports, setup, users or notification templates.
   - DELIVERY_STAFF    their own deliveries + the scan screen
   - CUSTOMER          read-only portal: their shipments, invoices, payments
============================================================ */
export const getMenus = (
  role: UserRole | null | undefined,
): Record<UserRole, MenuItem[]> => {
  const basePath = getDashboardPath(role);

  /* ---------------- BUILDING BLOCKS ---------------- */

  const dashboard: MenuItem = {
    name: "Dashboard",
    icon: LayoutDashboard,
    href: `${basePath}/overview`,
  };

  const shipments: MenuItem = {
    name: "Shipments",
    icon: Truck,
    sub: [
      { name: "All Shipments", icon: List, href: `${basePath}/shipments` },
      {
        name: "New Shipment",
        icon: PackagePlus,
        href: `${basePath}/shipments/create`,
      },
    ],
  };

  const tracking: MenuItem = {
    name: "Tracking",
    icon: History,
    sub: [
      { name: "Scan Screen", icon: ScanLine, href: `${basePath}/scan` },
      { name: "Event Log", icon: List, href: `${basePath}/tracking-events` },
    ],
  };

  const packages: MenuItem = {
    name: "Packages",
    icon: Package,
    sub: [
      { name: "All Packages", icon: List, href: `${basePath}/packages` },
      {
        name: "Add Package",
        icon: PackagePlus,
        href: `${basePath}/packages/create`,
      },
    ],
  };

  const transfers: MenuItem = {
    name: "Transfers",
    icon: ArrowLeftRight,
    sub: [
      { name: "All Transfers", icon: List, href: `${basePath}/transfers` },
      {
        name: "New Transfer",
        icon: Plus,
        href: `${basePath}/transfers/create`,
      },
    ],
  };

  const deliveries: MenuItem = {
    name: "Deliveries",
    icon: PackageCheck,
    sub: [
      { name: "All Deliveries", icon: List, href: `${basePath}/deliveries` },
      {
        name: "New Delivery",
        icon: ClipboardList,
        href: `${basePath}/deliveries/create`,
      },
    ],
  };

  const customers: MenuItem = {
    name: "Customers",
    icon: Contact,
    sub: [
      { name: "All Customers", icon: List, href: `${basePath}/customers` },
      {
        name: "Add Customer",
        icon: Plus,
        href: `${basePath}/customers/create`,
      },
    ],
  };

  // owner / admin: same as above plus the website sign-up requests
  const customersWithRequests: MenuItem = {
    ...customers,
    sub: [
      ...(customers.sub ?? []),
      {
        name: "Account Requests",
        icon: Inbox,
        href: `${basePath}/account-requests`,
      },
    ],
  };

  const billing: MenuItem = {
    name: "Billing",
    icon: Receipt,
    sub: [
      { name: "Invoices", icon: FileText, href: `${basePath}/invoices` },
      { name: "Payments", icon: Banknote, href: `${basePath}/payments` },
      { name: "Charges", icon: ReceiptText, href: `${basePath}/charges` },
    ],
  };

  const reports: MenuItem = {
    name: "Reports",
    icon: BarChart3,
    sub: [
      { name: "Reports", icon: TrendingUp, href: `${basePath}/reports` },
      { name: "Audit Log", icon: ScrollText, href: `${basePath}/audit-logs` },
    ],
  };

  const notifications: MenuItem = {
    name: "Notifications",
    icon: Bell,
    sub: [
      { name: "Log", icon: List, href: `${basePath}/notifications` },
      {
        name: "Templates",
        icon: MessageSquareText,
        href: `${basePath}/notification-templates`,
      },
    ],
  };

  const setup: MenuItem[] = [
    {
      name: "Branches",
      icon: Building2,
      sub: [
        { name: "All Branches", icon: List, href: `${basePath}/branches` },
        { name: "Add Branch", icon: Plus, href: `${basePath}/branches/create` },
      ],
    },
    {
      name: "Warehouse Locations",
      icon: Warehouse,
      sub: [
        {
          name: "All Locations",
          icon: List,
          href: `${basePath}/warehouse-locations`,
        },
        {
          name: "Add Location",
          icon: Plus,
          href: `${basePath}/warehouse-locations/create`,
        },
      ],
    },
    {
      name: "Service Types",
      icon: Tags,
      sub: [
        {
          name: "All Service Types",
          icon: List,
          href: `${basePath}/service-types`,
        },
        {
          name: "Add Service Type",
          icon: Plus,
          href: `${basePath}/service-types/create`,
        },
      ],
    },
    {
      name: "Users",
      icon: Users2,
      sub: [{ name: "All Users", icon: Users2, href: `${basePath}/users` }],
    },
    {
      name: "Settings",
      icon: Settings,
      sub: [
        {
          name: "Company",
          icon: Building,
          href: `${basePath}/settings/company`,
        },
        {
          name: "Status Flow",
          icon: Workflow,
          href: `${basePath}/settings/statuses`,
        },
      ],
    },
  ];

  const account: MenuItem[] = [
    {
      name: "Profile",
      icon: User,
      sub: [
        { name: "My Profile", icon: UserCheck, href: `${basePath}/profile` },
        { name: "Change Password", icon: KeyRound, href: `/password` },
      ],
    },
    { name: "Exit Dashboard", icon: MoveLeftIcon, href: `/` },
    { name: "Logout", icon: LogOut, href: `/logout` },
  ];

  /* ---------------- OWNER / ADMIN: everything ---------------- */
  const managementMenu: MenuItem[] = [
    dashboard,
    // daily operations
    shipments,
    tracking,
    packages,
    transfers,
    deliveries,
    // customers & money
    customersWithRequests,
    billing,
    // insights
    reports,
    notifications,
    // public website: logo, contact, page text, pictures, SEO
    { name: "Website", icon: Globe, href: `${basePath}/website` },
    // setup (set once, rarely changed)
    ...setup,
    ...account,
  ];

  /* ---------------- BRANCH STAFF: counter + warehouse ---------------- */
  // Books shipments, scans, moves cargo, takes payment at the counter.
  const branchStaffMenu: MenuItem[] = [
    dashboard,
    shipments,
    tracking,
    packages,
    transfers,
    deliveries,
    customers,
    {
      name: "Billing",
      icon: Receipt,
      sub: [
        { name: "Invoices", icon: FileText, href: `${basePath}/invoices` },
        { name: "Payments", icon: Banknote, href: `${basePath}/payments` },
        { name: "Charges", icon: ReceiptText, href: `${basePath}/charges` },
      ],
    },
    ...account,
  ];

  /* ---------------- DELIVERY STAFF: driver ---------------- */
  const deliveryStaffMenu: MenuItem[] = [
    {
      name: "My Deliveries",
      icon: PackageCheck,
      href: `${basePath}/deliveries`,
    },
    { name: "Scan Screen", icon: ScanLine, href: `${basePath}/scan` },
    ...account,
  ];

  /* ---------------- CUSTOMER: read-only portal ---------------- */
  const customerMenu: MenuItem[] = [
    { name: "My Shipments", icon: Truck, href: `${basePath}/shipments` },
    { name: "My Invoices", icon: FileText, href: `${basePath}/invoices` },
    { name: "My Payments", icon: Banknote, href: `${basePath}/payments` },
    ...account,
  ];

  /* ============================================================
     FINAL ROLE → MENU CONFIG
  ============================================================ */
  return {
    OWNER: managementMenu,
    ADMIN: managementMenu,
    BRANCH_STAFF: branchStaffMenu,
    DELIVERY_STAFF: deliveryStaffMenu,
    CUSTOMER: customerMenu,
  };
};
