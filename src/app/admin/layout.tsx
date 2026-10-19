import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AdminGuard from "@/components/admin/AdminGuard";
import AdminShell from "@/components/admin/AdminShell";
import { AdminStoreProvider } from "@/lib/admin/store";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/serverAuth";

export const metadata: Metadata = {
  title: "Admin | Priyo Shop",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  let adminUser;
  try {
    adminUser = await requireRole(["ADMIN", "SUPER_ADMIN", "MANAGER"]);
  } catch {
    redirect("/login?redirectTo=/admin");
  }

  const unread = await prisma.notification.count({ where: { userId: adminUser.id, readAt: null } });

  return (
    <AdminGuard>
      <AdminStoreProvider>
        <AdminShell unreadCount={unread}>{children}</AdminShell>
      </AdminStoreProvider>
    </AdminGuard>
  );
}
