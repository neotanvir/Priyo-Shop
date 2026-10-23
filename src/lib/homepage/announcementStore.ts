import "server-only";
import { PrismaSystemSettingRepository } from "@/lib/repositories/prisma";
import { ANNOUNCEMENT_KEY, normalizeStoredAnnouncement, type AnnouncementBarConfig } from "./announcement";

const repository = new PrismaSystemSettingRepository();

/** The saved announcement, or the default message until an admin saves one. */
export async function getAnnouncementConfig(): Promise<AnnouncementBarConfig> {
  const setting = await repository.findByKey(ANNOUNCEMENT_KEY);
  return normalizeStoredAnnouncement(setting?.value);
}

export async function setAnnouncementConfig(config: AnnouncementBarConfig): Promise<AnnouncementBarConfig> {
  await repository.setSetting(ANNOUNCEMENT_KEY, config, "Announcement bar");
  return config;
}
