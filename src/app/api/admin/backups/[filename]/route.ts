import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/serverAuth";
import { AuditLogService } from "@/lib/services/AuditLogService";
import { resolveBackupFile } from "@/lib/backup/core";

/**
 * Streams a backup file to the SUPER_ADMIN who requested it. The filename is
 * strictly validated (no traversal), the response is an attachment, and every
 * download is audit-logged.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  try {
    const admin = await requireRole(["SUPER_ADMIN"]);
    const { filename } = await params;

    const resolved = resolveBackupFile(decodeURIComponent(filename));
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: 400 });
    }

    let sizeBytes: number;
    try {
      sizeBytes = (await stat(resolved.filePath)).size;
    } catch {
      return NextResponse.json({ error: "Backup not found." }, { status: 404 });
    }

    await AuditLogService.logAction({
      actorId: admin.id,
      action: "DB_BACKUP_DOWNLOADED",
      targetType: "Backup",
      targetId: filename,
      remarks: `Downloaded ${filename} (${sizeBytes} bytes)`,
    });

    const stream = Readable.toWeb(createReadStream(resolved.filePath)) as ReadableStream<Uint8Array>;
    return new NextResponse(stream, {
      headers: {
        "Content-Type": "application/gzip",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(sizeBytes),
        "Cache-Control": "no-store",
      },
    });
  } catch {
    // Auth failures and anything unexpected — never leak internals.
    return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  }
}
