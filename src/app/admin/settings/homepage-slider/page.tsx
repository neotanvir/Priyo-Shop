import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import HeroSlidesForm from "@/components/admin/settings/HeroSlidesForm";
import { getHeroSlides } from "@/lib/homepage/heroSlidesStore";
import { MAX_HERO_SLIDES } from "@/lib/homepage/heroSlides";

export default async function HomepageSliderPage() {
  const slides = await getHeroSlides();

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
        title="Homepage Slider"
        description="Choose how many slides to show and upload an image for each. With no slides the standard banner is shown."
      />
      <HeroSlidesForm initialSlides={slides} maxSlides={MAX_HERO_SLIDES} />
    </div>
  );
}
