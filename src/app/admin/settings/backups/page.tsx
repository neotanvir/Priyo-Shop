import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import BackupsManager from "@/components/admin/settings/BackupsManager";

export default function BackupsPage() {
  return (
    <div className="flex flex-col gap-5">
      <Link
        href="/admin/settings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-primary-600"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Settings
      </Link>
      <AdminPageHeader
        title="Backups"
        description="One-click gzipped database backups, kept on the server (newest 14)."
      />

      <BackupsManager />

      <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-5 text-sm text-ink-600">
        <p className="font-semibold text-ink-900">What is in a backup — and what is not</p>
        <p>
          A backup contains the whole MySQL database: products, orders, customers (including
          password hashes), categories and settings. That is why only the super admin can open this
          page. <strong>Images are not included</strong> — they live in Cloudinary, which keeps its
          own copies; the database stores only their URLs.
        </p>
        <p className="font-semibold text-ink-900">Restoring a backup</p>
        <p>
          Download the <code>.sql.gz</code> file, then run{" "}
          <code>gunzip &lt; file.sql.gz | mariadb -u USER -p DATABASE</code> into an{" "}
          <strong>empty</strong> database (or use phpMyAdmin → Import).{" "}
          <strong>Restoring overwrites all current data</strong> — practise once on a copy first.
          There is intentionally no restore button. Full drill:{" "}
          <code>docs/backup-and-rollback.md</code>.
        </p>
      </div>
    </div>
  );
}
