"use client";

import { useCallback, useEffect, useState } from "react";
import { DatabaseBackup, Download, Loader2, Trash2, TriangleAlert } from "lucide-react";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import {
  createBackupAction,
  deleteBackupAction,
  listBackupsAction,
} from "@/app/actions/admin/backupActions";

interface BackupRow {
  filename: string;
  sizeBytes: number;
  createdAt: string;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function BackupsManager() {
  const toast = useToast();
  const [backups, setBackups] = useState<BackupRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BackupRow | null>(null);

  const refresh = useCallback(async () => {
    const res = await listBackupsAction();
    if (res.success) setBackups(res.backups);
    else toast.error(res.error);
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleCreate() {
    setCreating(true);
    const res = await createBackupAction();
    setCreating(false);
    if (res.success) {
      toast.success(`Backup created: ${res.filename} (${formatSize(res.sizeBytes)})`);
      await refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteBackupAction(deleteTarget.filename);
    setDeleting(false);
    setDeleteTarget(null);
    if (res.success) {
      toast.success("Backup deleted.");
      await refresh();
    } else {
      toast.error(res.error);
    }
  }

  const lastBackup = backups[0];
  const stale =
    !lastBackup || Date.now() - new Date(lastBackup.createdAt).getTime() > SEVEN_DAYS_MS;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-5">
        <div>
          <p className="text-sm font-bold text-ink-900">
            {lastBackup
              ? `Last backup: ${formatDate(lastBackup.createdAt)} (${formatSize(lastBackup.sizeBytes)})`
              : "No backup yet."}
          </p>
          <p className="text-xs text-ink-500">
            The database is dumped with mariadb-dump, gzipped, and kept on the server (newest 14
            files).
          </p>
        </div>
        <Button type="button" onClick={handleCreate} loading={creating} disabled={loading}>
          {creating ? "Creating…" : "Create backup now"}
        </Button>
      </div>

      {stale && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {lastBackup
            ? "The newest backup is older than 7 days. Create one now or check the cron job."
            : "There is no backup yet. Create one now, then set up the daily cron job (see the docs)."}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white">
        {loading ? (
          <div className="flex min-h-[160px] items-center justify-center gap-2 text-sm text-ink-400">
            <Loader2 className="size-5 animate-spin text-primary-600" aria-hidden="true" />
            Loading backups…
          </div>
        ) : backups.length === 0 ? (
          <div className="flex min-h-[160px] flex-col items-center justify-center gap-2 text-center text-ink-400">
            <DatabaseBackup className="size-8 text-gray-300" aria-hidden="true" />
            <p className="text-sm font-semibold text-ink-700">No backups yet</p>
            <p className="text-xs">Click “Create backup now” to make the first one.</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-ink-600">
              <tr>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Size</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {backups.map((backup) => (
                <tr key={backup.filename}>
                  <td className="px-4 py-3 font-medium text-ink-900">{formatDate(backup.createdAt)}</td>
                  <td className="px-4 py-3 text-ink-700">{formatSize(backup.sizeBytes)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <a
                        href={`/api/admin/backups/${encodeURIComponent(backup.filename)}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-gray-50 hover:text-primary-600"
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                        Download
                      </a>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(backup)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-danger-600 transition-colors hover:bg-danger-50"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={deleteTarget ? `Delete ${deleteTarget.filename}?` : ""}
        description="This permanently removes the backup file from the server. It cannot be undone."
        confirmLabel={deleting ? "Deleting…" : "Delete"}
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
