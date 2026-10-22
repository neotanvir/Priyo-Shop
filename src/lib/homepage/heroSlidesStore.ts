import "server-only";
import { PrismaSystemSettingRepository } from "@/lib/repositories/prisma";
import { HERO_SLIDES_KEY, normalizeStoredHeroSlides, type HeroSlide } from "./heroSlides";

const repository = new PrismaSystemSettingRepository();

/** Slides shown on the homepage, in order. Empty when none are configured. */
export async function getHeroSlides(): Promise<HeroSlide[]> {
  const setting = await repository.findByKey(HERO_SLIDES_KEY);
  return normalizeStoredHeroSlides(setting?.value);
}

export async function setHeroSlides(slides: HeroSlide[]): Promise<HeroSlide[]> {
  await repository.setSetting(HERO_SLIDES_KEY, { slides }, "Homepage hero slides");
  return slides;
}
