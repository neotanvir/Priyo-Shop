import Link from "next/link";
import Image from "next/image";
import HeroBanner from "@/components/storefront/HeroBanner";
import HeroSliderControls from "@/components/storefront/HeroSliderControls";
import type { HeroSlide } from "@/lib/homepage/heroSlides";

function SlideImage({ slide, priority }: { slide: HeroSlide; priority: boolean }) {
  const image = (
    <Image
      src={slide.imageUrl}
      alt={slide.alt}
      fill
      unoptimized
      priority={priority}
      sizes="100vw"
      className="object-cover"
    />
  );
  return slide.linkUrl ? (
    <Link href={slide.linkUrl} className="absolute inset-0 block" aria-label={slide.alt}>
      {image}
    </Link>
  ) : (
    image
  );
}

/**
 * Homepage hero. With no admin-configured slides this is the standard banner. One slide is a
 * plain image; several slides get a small client component that adds autoplay and controls.
 * Server-rendered; the first image is loaded eagerly, the rest lazily.
 */
export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  if (slides.length === 0) return <HeroBanner />;

  const frame = "relative aspect-[16/9] w-full overflow-hidden bg-primary-50 sm:aspect-[16/6]";

  return (
    <section aria-label="প্রিয় শপ — অফার ও নতুন সংগ্রহ">
      <h1 lang="bn" className="sr-only">
        প্রিয় শপ — শীতের সঙ্গী, সাশ্রয়ী শাল
      </h1>
      {slides.length === 1 ? (
        <div className={frame}>
          <SlideImage slide={slides[0]} priority />
        </div>
      ) : (
        <HeroSliderControls count={slides.length} className={frame}>
          {slides.map((slide, index) => (
            <div key={slide.id} className="relative h-full w-full shrink-0 basis-full">
              <SlideImage slide={slide} priority={index === 0} />
            </div>
          ))}
        </HeroSliderControls>
      )}
    </section>
  );
}
