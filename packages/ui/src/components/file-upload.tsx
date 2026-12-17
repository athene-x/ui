import { cn } from "cn"
import type * as React from "react"

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@athene-x/ui/components/attachment"
import { Progress } from "@athene-x/ui/components/progress"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { formatFileSize } from "@athene-x/ui/lib/file-size"

// The drop zone is the one part that needs the client. It is re-exported so
// that a page imports every part from this file.
export { FileUpload } from "@athene-x/ui/components/file-upload-client"
export type { FileRejection } from "@athene-x/ui/components/file-upload-client"

/** The files you're uploading or have uploaded, one `FileUploadItem` each. */
function FileUploadList({
  className,
  ...props
}: Omit<React.ComponentProps<"ul">, "className"> & { className?: string }) {
  return (
    <ul
      data-slot="file-upload-list"
      {...props}
      className={cn("flex min-w-0 flex-col gap-2", className)}
    />
  )
}

type FileUploadItemProps = Omit<
  React.ComponentProps<"li">,
  "className" | "children"
> & {
  className?: string
  /** File name, shown in full and wrapped when long. */
  name: string
  /** Size in bytes. */
  bytes?: number
  /** MIME type, used to pick the icon. */
  type?: string
  /** A preview image URL, such as from `URL.createObjectURL`. */
  previewUrl?: string
  /** Where the file is in its upload. */
  state?: "uploading" | "processing" | "error" | "done"
  /** Percent uploaded, 0 to 100, while `uploading`. Leave out when unknown. */
  progress?: number
  /** Why it failed, shown with `state="error"`. */
  errorMessage?: string
  /** Shows a remove button. During an upload, it should cancel it. */
  onRemove?: () => void
  /** Shows a retry button after an error. */
  onRetry?: () => void
  formatSize?: (bytes: number) => string
  removeLabel?: (name: string) => string
  cancelLabel?: (name: string) => string
  retryLabel?: (name: string) => string
  progressLabel?: (name: string) => string
  uploadingLabel?: string
  processingLabel?: string
  errorLabel?: string
}

function FileUploadItem({
  name,
  bytes,
  type,
  previewUrl,
  state = "done",
  progress,
  errorMessage,
  onRemove,
  onRetry,
  formatSize = formatFileSize,
  removeLabel = (file) => `Remove ${file}`,
  cancelLabel = (file) => `Cancel upload of ${file}`,
  retryLabel = (file) => `Retry ${file}`,
  progressLabel = (file) => `Uploading ${file}`,
  uploadingLabel = "Uploading",
  processingLabel = "Processing",
  errorLabel = "Upload failed",
  className,
  ...props
}: FileUploadItemProps) {
  const image = type?.startsWith("image/")
  const busy = state === "uploading" || state === "processing"

  return (
    <li data-slot="file-upload-item" {...props}>
      <Attachment
        size="xs"
        state={state}
        uploadingLabel={uploadingLabel}
        processingLabel={processingLabel}
        errorLabel={errorMessage ?? errorLabel}
        className={cn("w-full", className)}
      >
        <AttachmentMedia variant={previewUrl ? "image" : "icon"}>
          {previewUrl ? (
            <img src={previewUrl} alt="" />
          ) : image ? (
            <IconPlaceholder
              lucide="ImageIcon"
              tabler="IconPhoto"
              hugeicons="ImageIcon"
              phosphor="ImageIcon"
              remixicon="RiImageLine"
              aria-hidden
            />
          ) : (
            <IconPlaceholder
              lucide="FileIcon"
              tabler="IconFile"
              hugeicons="File01Icon"
              phosphor="FileIcon"
              remixicon="RiFileLine"
              aria-hidden
            />
          )}
        </AttachmentMedia>
        <AttachmentContent className="flex flex-col gap-1">
          <AttachmentTitle className="text-sm wrap-anywhere whitespace-normal">
            {name}
          </AttachmentTitle>
          {bytes !== undefined && (
            <AttachmentDescription className="mt-0 text-xs tabular-nums">
              {formatSize(bytes)}
            </AttachmentDescription>
          )}
          {state === "uploading" && (
            <Progress
              value={progress ?? null}
              aria-label={progressLabel(name)}
            />
          )}
        </AttachmentContent>
        {(onRetry || onRemove) && (
          <AttachmentActions className="self-start">
            {state === "error" && onRetry && (
              <AttachmentAction
                actionLabel={retryLabel(name)}
                onClick={onRetry}
              >
                <IconPlaceholder
                  lucide="RefreshCwIcon"
                  tabler="IconRefresh"
                  hugeicons="RefreshIcon"
                  phosphor="ArrowClockwiseIcon"
                  remixicon="RiRefreshLine"
                  aria-hidden
                />
              </AttachmentAction>
            )}
            {onRemove && (
              <AttachmentAction
                actionLabel={busy ? cancelLabel(name) : removeLabel(name)}
                onClick={onRemove}
              >
                <IconPlaceholder
                  lucide="XIcon"
                  tabler="IconX"
                  hugeicons="Cancel01Icon"
                  phosphor="XIcon"
                  remixicon="RiCloseLine"
                  aria-hidden
                />
              </AttachmentAction>
            )}
          </AttachmentActions>
        )}
      </Attachment>
    </li>
  )
}

export { FileUploadItem, FileUploadList }
