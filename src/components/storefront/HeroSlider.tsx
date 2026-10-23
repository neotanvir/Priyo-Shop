import Link from "next/link";
import Image from "next/image";
import HeroBanner from "@/components/storefront/HeroBanner";
import HeroSliderControls from "@/components/storefront/HeroSliderControls";
import Container from "@/components/ui/Container";
import type { HeroSlide } from "@/lib/homepage/heroSlides";
import type { HeroPoster } from "@/lib/homepage/heroPoster";
import { getI18n } from "@/lib/i18n/server";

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
 * Server-rendered; the first image is loaded eagerly, the rest lazily. An optional admin poster
 * (offers) sits beside the slider on large screens and below it on small ones.
 */
export default async function HeroSlider({ slides: storedSlides, poster }: { slides: HeroSlide[]; poster?: HeroPoster | null }) {
  const { tr, locale } = await getI18n();
  if (storedSlides.length === 0) return <HeroBanner />;
  // Slide descriptions are admin text; the built-in placeholder ones have an English version.
  const slides = storedSlides.map((slide) => ({ ...slide, alt: tr(slide.alt) }));

  const frame = "relative aspect-[16/9] w-full overflow-hidden bg-primary-50 sm:aspect-[16/6]";
  // Inside the slider+poster row the height comes from the row, not the aspect ratio.
  const frameInRow = `${frame} lg:aspect-auto lg:h-full lg:rounded-2xl`;

  const renderSlider = (sliderFrame: string) =>
    slides.length === 1 ? (
      <div className={sliderFrame}>
        <SlideImage slide={slides[0]} priority />
      </div>
    ) : (
      <HeroSliderControls count={slides.length} className={sliderFrame}>
        {slides.map((slide, index) => (
          <div key={slide.id} className="relative h-full w-full shrink-0 basis-full">
            <SlideImage slide={slide} priority={index === 0} />
          </div>
        ))}
      </HeroSliderControls>
    );

  // The poster is admin text, so its alt is shown as entered (not translated).
  const showPoster = Boolean(poster?.enabled && poster.imageUrl);

  return (
    <section aria-label={tr("প্রিয় শপ — অফার ও নতুন সংগ্রহ")} className="relative">
      <h1 lang={locale} className="sr-only">

        {tr("প্রিয় শপ — শীতের সঙ্গী, সাশ্রয়ী শাল")}
      </h1>
      {showPoster && poster ? (
        <Container>
          <div className="flex flex-col gap-3 lg:grid lg:aspect-[16/6] lg:grid-cols-3 lg:gap-4">
            <div className={poster.side === "left" ? "min-w-0 lg:order-2 lg:col-span-2" : "min-w-0 lg:order-1 lg:col-span-2"}>
              {renderSlider(frameInRow)}
            </div>
            <div className={poster.side === "left" ? "lg:order-1" : "lg:order-2"}>
              <div className="relative aspect-[16/7] w-full overflow-hidden bg-primary-50 lg:aspect-auto lg:h-full lg:rounded-2xl">
                {poster.linkUrl ? (
                  <Link href={poster.linkUrl} className="absolute inset-0 block" aria-label={poster.alt}>
                    <Image
                      src={poster.imageUrl}
                      alt={poster.alt}
                      fill
                      unoptimized
                      loading="lazy"
                      sizes="(min-width: 1024px) 33vw, 100vw"
                      className="object-cover"
                    />
                  </Link>
                ) : (
                  <Image
                    src={poster.imageUrl}
                    alt={poster.alt}
                    fill
                    unoptimized
                    loading="lazy"
                    sizes="(min-width: 1024px) 33vw, 100vw"
                    className="object-cover"
                  />
                )}
              </div>
            </div>
          </div>
        </Container>
      ) : (
        renderSlider(frame)
      )}
    </section>
  );
}
