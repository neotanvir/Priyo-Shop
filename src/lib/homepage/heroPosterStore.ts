import "server-only";
import { PrismaSystemSettingRepository } from "@/lib/repositories/prisma";
import { HERO_POSTER_KEY, normalizeStoredHeroPoster, type HeroPoster } from "./heroPoster";

const repository = new PrismaSystemSettingRepository();

/**
 * The offer poster shown beside the homepage slider. Null when it was never saved or the stored
 * value is unusable — the slider then stays full width exactly as before.
 */
export async function getHeroPoster(): Promise<HeroPoster | null> {
  const setting = await repository.findByKey(HERO_POSTER_KEY);
  if (!setting) return null;
  return normalizeStoredHeroPoster(setting.value);
}

export async function setHeroPoster(poster: HeroPoster): Promise<HeroPoster> {
  await repository.setSetting(HERO_POSTER_KEY, poster, "Homepage offer poster");
  return poster;
}
