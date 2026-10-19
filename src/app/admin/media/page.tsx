import AdminPageHeader from "@/components/admin/AdminPageHeader";
import MediaLibrary from "@/components/admin/media/MediaLibrary";

export const metadata = {
  title: "Media Library | Priyo Shop",
};

export default function AdminMediaPage() {
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title="Media Library"
        description="Upload, organize, and reuse images across products, banners, and content."
      />
      <MediaLibrary />
    </div>
  );
}
