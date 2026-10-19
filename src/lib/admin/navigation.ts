import {
  BarChart3,
  FolderTree,
  History,
  Image,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tag,
  Ticket,
  Truck,
  Users,
} from "lucide-react";
import type { AdminNavItem } from "./types";

export const adminNavItems: AdminNavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Categories", href: "/admin/categories", icon: FolderTree },
  { label: "Brands", href: "/admin/brands", icon: Tag },
  { label: "Media", href: "/admin/media", icon: Image },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { label: "Reports", href: "/admin/reports", icon: BarChart3 },
  { label: "Courier", href: "/admin/courier", icon: Truck },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Coupons", href: "/admin/coupons", icon: Ticket },
  { label: "Reviews", href: "/admin/reviews", icon: Star },
  { label: "Settings", href: "/admin/settings", icon: Settings },
  // SUPER_ADMIN-only — filtered out for every other role in AdminSidebar.
  { label: "Roles", href: "/admin/settings/roles", icon: ShieldCheck },
  // ADMIN/SUPER_ADMIN only — MANAGER excluded (Phase 3A decision), filtered
  // out in AdminSidebar.
  { label: "Audit Log", href: "/admin/audit-log", icon: History },
];
