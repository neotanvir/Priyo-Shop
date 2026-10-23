import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import HeroSlidesForm from "@/components/admin/settings/HeroSlidesForm";
import HeroPosterForm from "@/components/admin/settings/HeroPosterForm";
import { getHeroSlides } from "@/lib/homepage/heroSlidesStore";
import { getHeroPoster } from "@/lib/homepage/heroPosterStore";
import { MAX_HERO_SLIDES } from "@/lib/homepage/heroSlides";

export default async function HomepageSliderPage() {
  const [slides, poster] = await Promise.all([getHeroSlides(), getHeroPoster()]);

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

      <div className="mt-5 flex flex-col gap-4 border-t border-gray-100 pt-6">
        <div>
          <h2 className="text-lg font-bold text-ink-900">Offer poster</h2>
          <p className="text-sm text-ink-500">
            An optional static poster (for offers) beside the slider on large screens, stacked below it on
            phones and tablets. With the poster off, the slider keeps the full width.
          </p>
        </div>
        <HeroPosterForm initialPoster={poster} />
      </div>
    </div>
  );
}
