"use client";

import React, { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ImageIcon,
  Trash2Icon,
  CopyIcon,
  ExternalLinkIcon,
  FolderOpenIcon,
  RefreshCwIcon,
  FileWarningIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useEditorStore } from "@/store/editor-store";

interface AttachmentInfo {
  id: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  createdAt: string;
}

interface OrphanFile {
  fileName: string;
  filePath: string;
  fileSize: number;
}

interface AssetManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AssetManager({ open, onOpenChange }: AssetManagerProps) {
  const selectedFileId = useEditorStore((s) => s.selectedFileId);
  const [attachments, setAttachments] = useState<AttachmentInfo[]>([]);
  const [orphanFiles, setOrphanFiles] = useState<OrphanFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AttachmentInfo | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAttachments = useCallback(async () => {
    if (!selectedFileId) {
      setAttachments([]);
      setOrphanFiles([]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/attachments?fileId=${selectedFileId}`);
      if (res.ok) {
        const data = await res.json();
        setAttachments(data.attachments || []);
        setOrphanFiles(data.orphanFiles || []);
      }
    } catch (err) {
      console.error("Failed to fetch attachments:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedFileId]);

  useEffect(() => {
    if (open) {
      const frame = requestAnimationFrame(() => {
        void fetchAttachments();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [open, fetchAttachments]);

  const handleCopyUrl = useCallback((filePath: string) => {
    // filePath is like /Notes/assets/Getting Started/image.png or /assets/Getting Started/image.png
    // Convert to relative path: ./assets/{basename}/image.png
    const relativePath = filePath.startsWith("/") ? `.${filePath}` : `./${filePath}`;
    navigator.clipboard.writeText(relativePath).then(() => {
      toast.success("Copied image path");
    }).catch(() => {
      toast.error("Failed to copy");
    });
  }, []);

  const handleOpenInNewTab = useCallback((filePath: string) => {
    window.open(filePath, "_blank");
  }, []);

  const handleRequestDelete = useCallback((attachment: AttachmentInfo) => {
    setDeleteTarget(attachment);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      // Pass filePath directly - deleteAttachment uses filename-based matching
      await useEditorStore.getState().deleteAttachment(deleteTarget.id, deleteTarget.filePath);
      toast.success(`Deleted: ${deleteTarget.fileName}`);
      setDeleteTarget(null);
      // Refresh the list
      await fetchAttachments();
    } catch (err) {
      console.error("Failed to delete:", err);
      toast.error("Failed to delete image");
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, fetchAttachments]);

  const handleDeleteOrphan = useCallback(async (orphan: OrphanFile) => {
    try {
      await fetch("/api/attachments/orphan", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath: orphan.filePath }),
      });
      toast.success(`Deleted orphan: ${orphan.fileName}`);
      await fetchAttachments();
    } catch (err) {
      toast.error("Failed to delete orphan file");
    }
  }, [fetchAttachments]);

  const totalSize = attachments.reduce((acc, a) => acc + a.fileSize, 0) +
    orphanFiles.reduce((acc, o) => acc + o.fileSize, 0);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-2">
                <FolderOpenIcon className="h-5 w-5 text-emerald-500" />
                Asset Manager
              </DialogTitle>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {attachments.length} image{attachments.length !== 1 ? "s" : ""} · {formatFileSize(totalSize)}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={fetchAttachments}
                  disabled={loading}
                >
                  <RefreshCwIcon className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                </Button>
              </div>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto min-h-0">
            {!selectedFileId ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <ImageIcon className="h-10 w-10 mb-3 opacity-40" />
                <p className="text-sm">No file selected</p>
              </div>
            ) : loading ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCwIcon className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : attachments.length === 0 && orphanFiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <ImageIcon className="h-10 w-10 mb-3 opacity-40" />
                <p className="text-sm font-medium">No assets yet</p>
                <p className="text-xs mt-1">Paste or drag images into the editor to add assets</p>
              </div>
            ) : (
              <>
                {/* Attached Images */}
                {attachments.length > 0 && (
                  <div className="space-y-2 mb-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/60 px-1">
                      Attached Images ({attachments.length})
                    </h3>
                    <div className="grid grid-cols-1 gap-2">
                      {attachments.map((attachment) => (
                        <div
                          key={attachment.id}
                          className="group flex items-center gap-3 p-2.5 rounded-lg border border-border/60 hover:border-emerald-500/30 hover:bg-muted/30 transition-all duration-150"
                        >
                          {/* Thumbnail */}
                          <div className="h-12 w-12 rounded-md overflow-hidden bg-muted/50 shrink-0 border border-border/40">
                            <img
                              src={attachment.filePath}
                              alt={attachment.fileName}
                              className="h-full w-full object-cover"
                            />
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{attachment.fileName}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-muted-foreground">{formatFileSize(attachment.fileSize)}</span>
                              <span className="text-xs text-muted-foreground/40">·</span>
                              <span className="text-xs text-muted-foreground">{formatDate(attachment.createdAt)}</span>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleCopyUrl(attachment.filePath)}
                              title="Copy path"
                            >
                              <CopyIcon className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleOpenInNewTab(attachment.filePath)}
                              title="Open in new tab"
                            >
                              <ExternalLinkIcon className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => handleRequestDelete(attachment)}
                              title="Delete image"
                            >
                              <Trash2Icon className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Orphan Files */}
                {orphanFiles.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/60 px-1 flex items-center gap-1.5">
                      <FileWarningIcon className="h-3 w-3 text-amber-500" />
                      Orphan Files ({orphanFiles.length})
                    </h3>
                    <p className="text-xs text-muted-foreground px-1 mb-1">
                      Files not linked to any document in the database
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {orphanFiles.map((orphan, idx) => (
                        <div
                          key={idx}
                          className="group flex items-center gap-3 p-2.5 rounded-lg border border-amber-500/20 hover:border-amber-500/40 bg-amber-500/5 transition-all duration-150"
                        >
                          <div className="h-12 w-12 rounded-md overflow-hidden bg-muted/50 shrink-0 border border-amber-500/20">
                            <img
                              src={orphan.filePath}
                              alt={orphan.fileName}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{orphan.fileName}</p>
                            <span className="text-xs text-muted-foreground">{formatFileSize(orphan.fileSize)}</span>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                            onClick={() => handleDeleteOrphan(orphan)}
                            title="Delete orphan file"
                          >
                            <Trash2Icon className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Image</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong className="text-foreground">{deleteTarget?.fileName}</strong>?
              This will:
              <ul className="mt-2 ml-4 list-disc space-y-1 text-sm">
                <li>Permanently remove the image file from disk</li>
                <li>Remove its reference from the markdown content</li>
                <li>Delete the database record</li>
              </ul>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? (
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Deleting...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Trash2Icon className="h-4 w-4" />
                  Delete
                </span>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
