import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AnnouncementForm from "@/components/admin/settings/AnnouncementForm";
import { getAnnouncementConfig } from "@/lib/homepage/announcementStore";

export default async function AnnouncementSettingsPage() {
  const config = await getAnnouncementConfig();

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
        title="Announcement Bar"
        description="The thin strip above the header: share an offer or a business update. Visitors can close it."
      />
      <AnnouncementForm initialConfig={config} />
    </div>
  );
}
