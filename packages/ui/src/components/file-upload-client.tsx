"use client"

import { cva } from "class-variance-authority"
import { cn } from "cn"
import { useEffect, useId, useRef, useState } from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { EmptyMedia } from "@athene-x/ui/components/empty"
import {
  labelWithoutId,
  useEnclosingField,
} from "@athene-x/ui/hooks/use-enclosing-field"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { formatFileSize } from "@athene-x/ui/lib/file-size"
import { warnOnce } from "@athene-x/ui/lib/warn"

type RejectReason = "type" | "size" | "count"

type FileRejection = { file: File; reason: RejectReason }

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
  "className" | "onDrop" | "children" | "id" | "aria-label"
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
  /** Inside a Field it follows the Field unless set. */
  disabled?: boolean
  /** Marks the field invalid, such as when a required upload is missing. Inside a Field it follows the Field unless set. */
  invalid?: boolean
  /** Called with the files that passed the checks. Start uploading them here. */
  onFilesAdd?: (files: File[]) => void
  /** Called with the files that didn't pass, and why. Their messages are also shown. */
  onFilesReject?: (rejections: FileRejection[]) => void
  /** Id of the choose button, for a `<label htmlFor>` or `FieldLabel`. */
  id?: string
  /** Names the field. It is read with the text of the choose button, and in place of the Field's label. */
  "aria-label"?: string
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

// The look is `Empty`'s, through our rule for the zone; `sm` trades its padding for a
// smaller one and a single row once there is room (`@md/file-upload`).
const fileUploadVariants = cva(
  "cn-file-upload @container/file-upload relative flex w-full min-w-0 flex-col justify-center border border-input bg-background text-sm transition-colors data-dragging:border-solid data-dragging:border-ring data-dragging:bg-muted/60 data-invalid:border-destructive motion-reduce:transition-none",
  {
    variants: {
      size: { default: "min-h-40", sm: "p-4" },
      // Keeps the normal background when disabled: muted text on a muted
      // fill falls below contrast, and the disabled button already says it.
      blocked: { true: "cursor-not-allowed", false: "" },
    },
  }
)

const contentVariants = cva(
  "flex min-w-0 flex-col items-center gap-1 text-center",
  {
    variants: {
      size: {
        default: "",
        sm: "@md/file-upload:flex-row @md/file-upload:gap-3 @md/file-upload:text-start",
      },
    },
  }
)

// Full width, so that a hint that cannot break (`break-words` only breaks
// it once its box is narrower than it) wraps inside the zone.
const textVariants = cva("flex w-full min-w-0 flex-col gap-1")

const chooseRowVariants = cva(
  "flex flex-wrap items-center justify-center gap-x-2 gap-y-1",
  {
    variants: {
      size: { default: "", sm: "@md/file-upload:justify-start" },
    },
  }
)

const errorsVariants = cva(
  "w-full text-center text-sm text-[color:color-mix(in_oklab,var(--destructive)_75%,var(--foreground))] empty:hidden",
  {
    variants: {
      size: { default: "", sm: "@md/file-upload:text-start" },
    },
  }
)

const arrowUp = (
  <IconPlaceholder
    lucide="ArrowUpIcon"
    tabler="IconArrowUp"
    hugeicons="ArrowUp01Icon"
    phosphor="ArrowUpIcon"
    remixicon="RiArrowUpLine"
  />
)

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
  disabled: disabledProp,
  invalid: invalidProp,
  onFilesAdd,
  onFilesReject,
  id: idProp,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  hint,
  size = "default",
  formatSize = formatFileSize,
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
  const buttonRef = useRef<HTMLButtonElement>(null)
  const depth = useRef(0)
  const [dragging, setDragging] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const generatedId = useId()
  const hintId = `${generatedId}hint`
  const errorId = `${generatedId}errors`
  const labelId = `${generatedId}label`
  const textId = `${generatedId}text`
  // The button is not a Base UI field control, so the Field around it is
  // read from the DOM. The caller's own props come first.
  const field = useEnclosingField(buttonRef)
  const disabled = disabledProp ?? field.disabled
  const buttonId = idProp ?? `${generatedId}button`
  const full = maxFiles !== undefined && fileCount >= maxFiles
  const blocked = disabled || full
  const showInvalid = (invalidProp ?? field.invalid) || errors.length > 0
  // The caller's `aria-label` or the Field's label and the button's own text
  // name it together, so the name keeps the words on the button (a name
  // without them fails WCAG 2.5.3). `aria-labelledby` of the caller's replaces
  // all of it.
  const nameId = ariaLabel === undefined ? field.labelId : labelId
  const labelledBy =
    ariaLabelledby ?? (nameId ? `${nameId} ${textId}` : undefined)
  const describedBy =
    [
      ariaDescribedby ?? field.describedBy,
      hint ? hintId : undefined,
      errors.length > 0 ? errorId : undefined,
    ]
      .filter(Boolean)
      .join(" ") || undefined

  useEffect(() => {
    if (labelWithoutId(buttonRef.current, { ariaLabel, ariaLabelledby })) {
      warnOnce(
        "FileUpload: its label has no `id`, so the label replaces the button's visible words in its name. Give `FieldLabel` an `id`."
      )
    }
  })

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

  return (
    <div
      data-slot="file-upload"
      data-dragging={dragging || undefined}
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
        if (!event.dataTransfer.types.includes("Files")) return
        // Without this the browser opens the file instead of dropping it, and
        // a zone that takes no files must still keep it from doing so.
        event.preventDefault()
        event.dataTransfer.dropEffect = blocked ? "none" : "copy"
      }}
      onDragLeave={(event) => {
        onDragLeave?.(event)
        // dragleave also fires when moving onto a child, so only the last
        // one out ends the drag.
        depth.current = Math.max(0, depth.current - 1)
        if (depth.current === 0) setDragging(false)
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return
        event.preventDefault()
        depth.current = 0
        setDragging(false)
        if (blocked || event.dataTransfer.files.length === 0) return
        take(event.dataTransfer.files)
      }}
      className={cn(fileUploadVariants({ size, blocked }), className)}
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
        className={contentVariants({ size })}
      >
        {size === "default" && (
          <EmptyMedia variant="icon" aria-hidden="true">
            {arrowUp}
          </EmptyMedia>
        )}
        <div className={textVariants()}>
          <div className={chooseRowVariants({ size })}>
            {ariaLabel !== undefined && ariaLabelledby === undefined && (
              <span id={labelId} className="sr-only">
                {ariaLabel}
              </span>
            )}
            <Button
              ref={buttonRef}
              id={buttonId}
              type="button"
              variant="outline"
              disabled={blocked}
              aria-labelledby={labelledBy}
              aria-describedby={describedBy}
              aria-invalid={showInvalid || undefined}
              onClick={() => inputRef.current?.click()}
              startIcon={size === "sm" ? arrowUp : undefined}
            >
              <span id={textId}>{chooseLabel}</span>
            </Button>
            <span className="text-muted-foreground">
              {dragging ? dropActiveLabel : dropLabel}
            </span>
          </div>
          {hint && (
            <p
              id={hintId}
              className="max-w-full text-xs break-words text-muted-foreground"
            >
              {hint}
            </p>
          )}
        </div>
      </div>
      <output
        id={errorId}
        data-slot="file-upload-errors"
        aria-live="polite"
        className={errorsVariants({ size })}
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

export { FileUpload }
export type { FileRejection }
