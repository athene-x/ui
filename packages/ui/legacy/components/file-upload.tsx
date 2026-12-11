"use client"

import {
  IconFile,
  IconPhoto,
  IconRefresh,
  IconUpload,
  IconX,
} from "@tabler/icons-react"
import { useEffect, useId, useRef, useState } from "react"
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
import { Button } from "@athene-x/ui/components/button"
import { Progress } from "@athene-x/ui/components/progress"
import { cn } from "@athene-x/ui/lib/utils"
import { warnOnce } from "@athene-x/ui/lib/warn"

type RejectReason = "type" | "size" | "count"

type FileRejection = { file: File; reason: RejectReason }

const defaultFormatSize = (bytes: number) => {
  const units = ["byte", "kilobyte", "megabyte", "gigabyte"] as const
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return new Intl.NumberFormat("en", {
    style: "unit",
    unit: units[unit],
    unitDisplay: unit === 0 ? "long" : "short",
    maximumFractionDigits: unit === 0 ? 0 : 1,
  }).format(value)
}

/** Whether `file` matches an `accept` list such as `image/*,.pdf`. */
function accepts(file: File, accept: string | undefined) {
  if (!accept) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return accept
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) =>
      rule.startsWith(".")
        ? name.endsWith(rule)
        : rule.endsWith("/*")
          ? type.startsWith(rule.slice(0, -1))
          : type === rule
    )
}

type FileUploadProps = Omit<
  React.ComponentProps<"div">,
  "className" | "onDrop" | "children"
> & {
  className?: string
  /** File types to allow, as in `<input accept>`: `image/*,.pdf`. */
  accept?: string
  /** Largest file allowed, in bytes. */
  maxSize?: number
  /** Most files allowed in total, counting `fileCount` already added. */
  maxFiles?: number
  /** How many files are already in your list, so `maxFiles` counts them. */
  fileCount?: number
  /** Allow choosing more than one file at a time. */
  multiple?: boolean
  disabled?: boolean
  /** Marks the field invalid, such as when a required upload is missing. */
  invalid?: boolean
  /** Called with the files that passed the checks. Start uploading them here. */
  onFilesAdd?: (files: File[]) => void
  /** Called with the files that didn't pass, and why. Their messages are also shown. */
  onFilesReject?: (rejections: FileRejection[]) => void
  /** Id of the choose button, for a `<label htmlFor>` or `FieldLabel`. */
  id?: string
  /** Text such as "PDF or JPG, up to 10 MB". */
  hint?: React.ReactNode
  /** Size of the drop area. `sm` is a single row. */
  size?: "sm" | "default"
  /** Turns a byte count into text, such as "2.4 MB". */
  formatSize?: (bytes: number) => string
  chooseLabel?: string
  /** Shown next to the button. */
  dropLabel?: string
  /** Shown while files are dragged over the area. */
  dropActiveLabel?: string
  typeErrorLabel?: (file: File) => string
  sizeErrorLabel?: (file: File, maxSize: string) => string
  countErrorLabel?: (maxFiles: number) => string
}

/**
 * Where people choose or drop files. It checks type, size and count, then
 * hands the accepted files to `onFilesAdd`: uploading is yours. Show each
 * file with `FileUploadItem` in a `FileUploadList`.
 */
function FileUpload({
  accept,
  maxSize,
  maxFiles,
  fileCount = 0,
  multiple = true,
  disabled = false,
  invalid = false,
  onFilesAdd,
  onFilesReject,
  id,
  hint,
  size = "default",
  formatSize = defaultFormatSize,
  chooseLabel = multiple ? "Choose files" : "Choose a file",
  dropLabel = multiple ? "or drag them here" : "or drag it here",
  dropActiveLabel = "Drop to add",
  typeErrorLabel = (file) => `${file.name} isn't an accepted file type.`,
  sizeErrorLabel = (file, max) => `${file.name} is larger than ${max}.`,
  countErrorLabel = (max) =>
    max === 1 ? "You can add 1 file." : `You can add up to ${max} files.`,
  className,
  onDragEnter,
  onDragOver,
  onDragLeave,
  ...props
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const depth = useRef(0)
  const [dragging, setDragging] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const hintId = useId()
  const errorId = useId()
  const full = maxFiles !== undefined && fileCount >= maxFiles
  const blocked = disabled || full
  const showInvalid = invalid || errors.length > 0

  useEffect(() => {
    if (maxFiles !== undefined && maxFiles > 1 && !multiple) {
      warnOnce(
        "FileUpload: `maxFiles` is more than 1 but `multiple` is false, so only one file can be chosen at a time."
      )
    }
  }, [maxFiles, multiple])

  const take = (list: FileList | File[]) => {
    const files = Array.from(list)
    const added: File[] = []
    const rejected: FileRejection[] = []
    let room =
      maxFiles === undefined ? Number.POSITIVE_INFINITY : maxFiles - fileCount
    if (!multiple) room = Math.min(room, 1)
    for (const file of files) {
      if (!accepts(file, accept)) rejected.push({ file, reason: "type" })
      else if (maxSize !== undefined && file.size > maxSize)
        rejected.push({ file, reason: "size" })
      else if (added.length >= room) rejected.push({ file, reason: "count" })
      else added.push(file)
    }
    const messages = rejected
      .filter((rejection) => rejection.reason !== "count")
      .map(({ file, reason }) =>
        reason === "type"
          ? typeErrorLabel(file)
          : sizeErrorLabel(file, formatSize(maxSize ?? 0))
      )
    if (rejected.some((rejection) => rejection.reason === "count")) {
      messages.push(countErrorLabel(multiple ? (maxFiles ?? 1) : 1))
    }
    // Several files can share one message, such as a custom label without the file name.
    setErrors([...new Set(messages)])
    if (added.length > 0) onFilesAdd?.(added)
    if (rejected.length > 0) onFilesReject?.(rejected)
  }

  const describedBy =
    [hint ? hintId : null, errors.length > 0 ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined

  return (
    <div
      data-slot="file-upload"
      data-size={size}
      data-dragging={dragging || undefined}
      data-disabled={blocked || undefined}
      data-invalid={showInvalid || undefined}
      {...props}
      onDragEnter={(event) => {
        onDragEnter?.(event)
        if (blocked || !event.dataTransfer.types.includes("Files")) return
        event.preventDefault()
        depth.current += 1
        setDragging(true)
      }}
      onDragOver={(event) => {
        onDragOver?.(event)
        if (blocked || !event.dataTransfer.types.includes("Files")) return
        // Without this the browser opens the file instead of dropping it.
        event.preventDefault()
        event.dataTransfer.dropEffect = "copy"
      }}
      onDragLeave={(event) => {
        onDragLeave?.(event)
        // dragleave also fires when moving onto a child, so only the last
        // one out ends the drag.
        depth.current = Math.max(0, depth.current - 1)
        if (depth.current === 0) setDragging(false)
      }}
      onDrop={(event) => {
        if (blocked) return
        event.preventDefault()
        depth.current = 0
        setDragging(false)
        take(event.dataTransfer.files)
      }}
      className={cn(
        "group/file-upload @container/file-upload relative flex min-w-0 flex-col justify-center gap-3 rounded-xl border-(length:--surface-border-width) border-dashed border-input bg-background text-sm transition-colors motion-reduce:transition-none",
        size === "sm" ? "p-4" : "min-h-40 p-6",
        "data-dragging:border-solid data-dragging:border-ring data-dragging:bg-muted/60",
        "data-invalid:border-destructive",
        // Keeps the normal background when disabled: muted text on a muted
        // fill falls below contrast, and the disabled button already says it.
        "data-disabled:cursor-not-allowed",
        className
      )}
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={accept}
        multiple={multiple}
        disabled={blocked}
        onChange={(event) => {
          if (event.currentTarget.files) take(event.currentTarget.files)
          // Lets the same file be chosen again after it's removed.
          event.currentTarget.value = ""
        }}
      />
      <div
        data-slot="file-upload-content"
        className={cn(
          "flex min-w-0 flex-col items-center gap-3 text-center",
          size === "sm" && "@md/file-upload:flex-row @md/file-upload:text-start"
        )}
      >
        {size === "default" && (
          <span
            aria-hidden
            className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground [&>svg]:size-5"
          >
            <IconUpload />
          </span>
        )}
        <div
          className={cn(
            "flex min-w-0 flex-col items-center gap-1",
            size === "sm" && "@md/file-upload:items-start"
          )}
        >
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <Button
              id={id}
              variant="outline"
              disabled={blocked}
              aria-describedby={describedBy}
              aria-invalid={showInvalid || undefined}
              onClick={() => inputRef.current?.click()}
              startIcon={size === "sm" ? <IconUpload /> : undefined}
            >
              {chooseLabel}
            </Button>
            <span className="text-muted-foreground">
              {dragging ? dropActiveLabel : dropLabel}
            </span>
          </div>
          {hint && (
            <p id={hintId} className="text-xs text-muted-foreground">
              {hint}
            </p>
          )}
        </div>
      </div>
      <output
        id={errorId}
        data-slot="file-upload-errors"
        aria-live="polite"
        className={cn(
          "w-full text-center text-sm text-[color:color-mix(in_oklab,var(--destructive)_75%,var(--foreground))] empty:hidden",
          size === "sm" && "@md/file-upload:text-start"
        )}
      >
        {errors.map((message) => (
          <span key={message} className="block wrap-anywhere">
            {message}
          </span>
        ))}
      </output>
    </div>
  )
}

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
  size?: number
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
  size,
  type,
  previewUrl,
  state = "done",
  progress,
  errorMessage,
  onRemove,
  onRetry,
  formatSize = defaultFormatSize,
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
    <li data-slot="file-upload-item" data-state={state} {...props}>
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
            <IconPhoto aria-hidden />
          ) : (
            <IconFile aria-hidden />
          )}
        </AttachmentMedia>
        <AttachmentContent className="flex flex-col gap-1">
          <AttachmentTitle className="text-sm">{name}</AttachmentTitle>
          {size !== undefined && (
            <AttachmentDescription className="mt-0 text-xs tabular-nums">
              {formatSize(size)}
            </AttachmentDescription>
          )}
          {state === "uploading" && (
            <Progress
              value={progress ?? null}
              size="sm"
              aria-label={progressLabel(name)}
            />
          )}
        </AttachmentContent>
        {(onRetry || onRemove) && (
          <AttachmentActions className="shrink-0 self-start">
            {state === "error" && onRetry && (
              <AttachmentAction
                size="icon-sm"
                actionLabel={retryLabel(name)}
                onClick={onRetry}
              >
                <IconRefresh aria-hidden />
              </AttachmentAction>
            )}
            {onRemove && (
              <AttachmentAction
                size="icon-sm"
                actionLabel={busy ? cancelLabel(name) : removeLabel(name)}
                onClick={onRemove}
              >
                <IconX aria-hidden />
              </AttachmentAction>
            )}
          </AttachmentActions>
        )}
      </Attachment>
    </li>
  )
}

export { FileUpload, FileUploadItem, FileUploadList }
export type { FileRejection }
