import { cloneElement, type ComponentProps, type ReactElement } from "react"

import { Button } from "@athene-x/ui/components/button"
import { cn } from "@athene-x/ui/lib/utils"

type AttachmentState = "idle" | "uploading" | "processing" | "error" | "done"
type AttachmentSize = "xs" | "sm" | "default"

const padding = { xs: "p-3", sm: "p-4", default: "p-6" }

function Attachment({
  className,
  children,
  state = "done",
  size = "default",
  orientation = "horizontal",
  idleLabel = "Ready to upload",
  uploadingLabel = "Uploading",
  processingLabel = "Processing",
  errorLabel = "Upload failed",
  doneLabel,
  ...props
}: ComponentProps<"div"> & {
  state?: AttachmentState
  size?: AttachmentSize
  orientation?: "horizontal" | "vertical"
  idleLabel?: string
  uploadingLabel?: string
  processingLabel?: string
  errorLabel?: string
  /** Optional confirmation after upload. Empty for an existing attachment. */
  doneLabel?: string
}) {
  const status = {
    idle: idleLabel,
    uploading: uploadingLabel,
    processing: processingLabel,
    error: errorLabel,
    done: doneLabel,
  }[state]

  return (
    <div
      data-slot="attachment"
      data-state={state}
      data-size={size}
      data-orientation={orientation}
      aria-busy={state === "uploading" || state === "processing" || undefined}
      {...props}
      className={cn(
        "group/attachment relative flex w-fit max-w-full min-w-0 flex-wrap gap-3 rounded-xl border-(length:--surface-border-width) border-border bg-card text-sm text-card-foreground shadow-(--surface-shadow) has-[>[data-slot=attachment-trigger]:hover]:bg-muted/50 data-[state=error]:border-destructive/50 data-[state=idle]:border-dashed motion-safe:transition-colors",
        orientation === "vertical"
          ? "w-48 flex-col items-stretch"
          : "items-center",
        padding[size],
        className
      )}
    >
      {children}
      <output
        data-slot="attachment-status"
        className={cn(
          "w-full basis-full text-sm wrap-anywhere text-muted-foreground empty:sr-only",
          state === "error" &&
            "text-[color:color-mix(in_oklab,var(--destructive)_75%,var(--foreground))]"
        )}
      >
        {status}
      </output>
    </div>
  )
}

function AttachmentGroup({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="attachment-group"
      {...props}
      className={cn("flex min-w-0 flex-wrap items-start gap-3", className)}
    />
  )
}

function AttachmentMedia({
  className,
  variant = "icon",
  ...props
}: ComponentProps<"div"> & { variant?: "icon" | "image" }) {
  return (
    <div
      data-slot="attachment-media"
      data-variant={variant}
      {...props}
      className={cn(
        "grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-muted text-foreground group-data-[size=sm]/attachment:size-9 group-data-[size=xs]/attachment:size-8 [&>svg]:size-5",
        variant === "image" &&
          "group-data-[orientation=vertical]/attachment:aspect-video group-data-[orientation=vertical]/attachment:h-auto group-data-[orientation=vertical]/attachment:w-full [&>img]:size-full [&>img]:object-cover",
        className
      )}
    />
  )
}

function AttachmentContent({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="attachment-content"
      {...props}
      className={cn(
        "min-w-0 flex-1 basis-28 group-data-[orientation=vertical]/attachment:basis-auto",
        className
      )}
    />
  )
}

function AttachmentTitle({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="attachment-title"
      {...props}
      className={cn(
        "block min-w-0 text-base font-semibold wrap-anywhere",
        className
      )}
    />
  )
}

function AttachmentDescription({
  className,
  ...props
}: ComponentProps<"span">) {
  return (
    <span
      data-slot="attachment-description"
      {...props}
      className={cn(
        "mt-1 block min-w-0 text-sm wrap-anywhere text-muted-foreground",
        className
      )}
    />
  )
}

function AttachmentActions({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="attachment-actions"
      {...props}
      className={cn(
        "relative z-10 flex min-w-0 flex-wrap items-center gap-1",
        className
      )}
    />
  )
}

function AttachmentAction({
  className,
  actionLabel,
  size = "icon",
  variant = "ghost",
  ...props
}: ComponentProps<typeof Button> & {
  /** Accessible name for an icon-only attachment action. */
  actionLabel?: string
}) {
  return (
    <Button
      aria-label={actionLabel}
      data-slot="attachment-action"
      variant={variant}
      size={size}
      {...props}
      className={cn(className)}
    />
  )
}

function AttachmentTrigger({
  className,
  children,
  render,
  type = "button",
  openLabel,
  ...props
}: ComponentProps<"button"> & {
  /** Link or button that covers the card. Place sibling actions within AttachmentActions. */
  render?: ReactElement<{
    children?: React.ReactNode
    className?: string
    "aria-label"?: string
  }>
  /** Accessible name for the card's primary action. */
  openLabel?: string
}) {
  const content = children ?? render?.props.children
  const elementProps = {
    "data-slot": "attachment-trigger",
    "aria-label":
      openLabel ??
      render?.props["aria-label"] ??
      (content == null ? "Open attachment" : undefined),
    ...props,
    className: cn(
      "absolute inset-0 z-[1] rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none",
      className,
      render?.props.className
    ),
    children: content,
  }

  return render ? (
    cloneElement(render, elementProps)
  ) : (
    <button type={type} {...elementProps} />
  )
}

export {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
}
