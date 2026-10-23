"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/serverAuth";
import { AuditLogService } from "@/lib/services/AuditLogService";
import {
  createDatabaseBackup,
  deleteDatabaseBackup,
  listDatabaseBackups,
  type BackupFileInfo,
} from "@/lib/backup/core";

/**
 * Backup server actions — SUPER_ADMIN only (a backup contains customer data and
 * password hashes). Every action writes an audit-log entry; error messages are
 * already sanitised by the backup core (no host, user, password or paths).
 */

export async function listBackupsAction(): Promise<
  { success: true; backups: BackupFileInfo[] } | { success: false; error: string }
> {
  try {
    await requireRole(["SUPER_ADMIN"]);
    const backups = await listDatabaseBackups();
    return { success: true, backups };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load backups.";
    return { success: false, error: message };
  }
}

export async function createBackupAction(): Promise<
  { success: true; filename: string; sizeBytes: number } | { success: false; error: string }
> {
  try {
    const admin = await requireRole(["SUPER_ADMIN"]);
    const result = await createDatabaseBackup();
    if (!result.success) return { success: false, error: result.error };

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "DB_BACKUP_CREATED",
      targetType: "Backup",
      targetId: result.filename,
      remarks: `${result.filename} (${result.sizeBytes} bytes)`,
    });
    revalidatePath("/admin/settings/backups");
    return { success: true, filename: result.filename, sizeBytes: result.sizeBytes };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create the backup.";
    return { success: false, error: message };
  }
}

export async function deleteBackupAction(
  filename: string,
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const admin = await requireRole(["SUPER_ADMIN"]);
    const result = await deleteDatabaseBackup(filename);
    if (!result.success) return result;

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "DB_BACKUP_DELETED",
      targetType: "Backup",
      targetId: filename,
      remarks: `Deleted ${filename}`,
    });
    revalidatePath("/admin/settings/backups");
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete the backup.";
    return { success: false, error: message };
  }
}
