'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, FileText, Paperclip, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { useUIStore } from '@/stores/ui-store';

interface FileItem {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  uploadedBy: { fullName: string };
}

export function AttachmentsSheet({
  documentId,
  canEdit,
}: {
  documentId: string;
  canEdit: boolean;
}) {
  const queryClient = useQueryClient();
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const { rightDrawer, setRightDrawer } = useUIStore();
  const open = rightDrawer === 'files';

  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [previewFile, setPreviewFile] = useState<{
    fileName: string;
    mimeType: string;
    url: string;
  } | null>(null);

  const filesQuery = useQuery({
    queryKey: ['doc', documentId, 'files'],
    queryFn: () => apiFetch<FileItem[]>(`/docs/${documentId}/files`),
    enabled: open && Boolean(activeOrgId),
  });

  const handleFileUpload = async (file: File) => {
    try {
      setUploadProgress(5);
      const { fileId, presignedPutUrl } = await apiFetch<{
        fileId: string;
        presignedPutUrl: string;
      }>('/files/presign-upload', {
        method: 'POST',
        body: JSON.stringify({
          documentId,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
        }),
      });

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', presignedPutUrl);
        xhr.setRequestHeader(
          'Content-Type',
          file.type || 'application/octet-stream',
        );
        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable) {
            setUploadProgress(Math.round((evt.loaded / evt.total) * 90));
          }
        };
        xhr.onload = () =>
          xhr.status >= 200 && xhr.status < 300
            ? resolve()
            : reject(new Error(`S3 upload failed (${xhr.status})`));
        xhr.onerror = () => reject(new Error('Network error uploading to S3'));
        xhr.send(file);
      });

      await apiFetch(`/files/${fileId}/confirm`, { method: 'POST' });
      setUploadProgress(100);
      queryClient.invalidateQueries({ queryKey: ['doc', documentId, 'files'] });
      toast.success(`Uploaded ${file.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setTimeout(() => setUploadProgress(null), 600);
    }
  };

  const openPreview = async (fileId: string) => {
    try {
      const res = await apiFetch<{
        fileName: string;
        mimeType: string;
        url: string;
      }>(`/files/${fileId}/download-url`);
      setPreviewFile(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load preview');
    }
  };

  if (!open) return null;

  return (
    <>
      <aside className="fixed bottom-0 right-0 top-[52px] z-30 flex w-[360px] flex-col border-l bg-card shadow-lg">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Paperclip className="h-4 w-4" />
            Attachments
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close attachments"
            onClick={() => setRightDrawer('none')}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {canEdit && (
          <div className="border-b p-3 space-y-2">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground hover:bg-muted/40">
              <Upload className="mb-1 h-4 w-4 text-primary" />
              <span>Click to upload PNG, JPG, PDF, or TXT</span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileUpload(f);
                  e.target.value = '';
                }}
              />
            </label>
            {uploadProgress !== null && (
              <div className="space-y-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Uploading... {uploadProgress}%
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex-1 divide-y overflow-y-auto">
          {(filesQuery.data?.length ?? 0) === 0 ? (
            <p className="p-6 text-center text-xs text-muted-foreground">
              No files attached yet.
            </p>
          ) : (
            filesQuery.data?.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between gap-2 p-3 text-sm"
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <FileText className="h-4 w-4 shrink-0 text-primary" />
                  <div className="truncate">
                    <div className="truncate font-medium">{f.fileName}</div>
                    <div className="text-xs text-muted-foreground">
                      {(f.sizeBytes / 1024).toFixed(1)} KB ·{' '}
                      {f.uploadedBy.fullName}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Preview ${f.fileName}`}
                    onClick={() => openPreview(f.id)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>

      <Dialog
        open={Boolean(previewFile)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPreviewFile(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{previewFile?.fileName}</DialogTitle>
          </DialogHeader>
          {previewFile && (
            <div className="space-y-3">
              {previewFile.mimeType.startsWith('image/') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewFile.url}
                  alt={previewFile.fileName}
                  className="max-h-[420px] w-full rounded object-contain"
                />
              ) : (
                <iframe
                  src={previewFile.url}
                  title={previewFile.fileName}
                  className="h-[420px] w-full rounded border"
                />
              )}
              <div className="flex justify-end">
                <Button asChild size="sm" variant="outline">
                  <a
                    href={previewFile.url}
                    target="_blank"
                    rel="noreferrer"
                    download={previewFile.fileName}
                  >
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    Download
                  </a>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
