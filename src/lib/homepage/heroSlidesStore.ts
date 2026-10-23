import "server-only";
import { PrismaSystemSettingRepository } from "@/lib/repositories/prisma";
import { DEFAULT_HERO_SLIDES, HERO_SLIDES_KEY, normalizeStoredHeroSlides, type HeroSlide } from "./heroSlides";

const repository = new PrismaSystemSettingRepository();

/**
 * Slides shown on the homepage, in order. Before an admin has ever saved the slider the placeholder
 * slides are returned; once saved, exactly what was saved (an empty list means the standard banner).
 */
export async function getHeroSlides(): Promise<HeroSlide[]> {
  const setting = await repository.findByKey(HERO_SLIDES_KEY);
  if (!setting) return DEFAULT_HERO_SLIDES.map((slide) => ({ ...slide }));
  return normalizeStoredHeroSlides(setting.value);
}

export async function setHeroSlides(slides: HeroSlide[]): Promise<HeroSlide[]> {
  await repository.setSetting(HERO_SLIDES_KEY, { slides }, "Homepage hero slides");
  return slides;
}
