import type * as React from "react"

import { renderElement } from "@athene-x/ui/lib/render"
import { cn } from "@athene-x/ui/lib/utils"

function MessageGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-group"
      {...props}
      className={cn("flex min-w-0 flex-col gap-4", className)}
    />
  )
}

function Message({
  align = "start",
  size = "default",
  className,
  children,
  render,
  ...props
}: React.ComponentProps<"article"> & {
  /** Places the avatar and content on the logical start or end of the message. */
  align?: "start" | "end"
  /** Uses a smaller avatar and tighter spacing. */
  size?: "sm" | "default"
  /**
   * Element to use for the message. Keep it an `article` or a `section`:
   * inside anything else, such as a list item, `MessageHeader` and
   * `MessageFooter` become landmarks of the whole page.
   */
  render?: React.ReactElement<{
    className?: string
    children?: React.ReactNode
  }>
}) {
  const elementProps = {
    "data-slot": "message",
    "data-align": align,
    "data-size": size,
    ...props,
    className: cn(
      "group/message flex min-w-0 items-start gap-3 text-sm/relaxed data-[align=end]:flex-row-reverse data-[size=sm]:gap-2",
      className
    ),
    children,
  }

  return renderElement(render, "article", elementProps)
}

function MessageAvatar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-avatar"
      {...props}
      className={cn(
        "grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-sm font-semibold text-foreground group-data-[size=sm]/message:size-8 [&>img]:size-full [&>img]:object-cover",
        className
      )}
    />
  )
}

function MessageContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-content"
      {...props}
      className={cn(
        "flex min-w-0 flex-1 flex-col items-start gap-1 wrap-anywhere group-data-[align=end]/message:items-end",
        className
      )}
    />
  )
}

function MessageHeader({
  className,
  ...props
}: React.ComponentProps<"header">) {
  return (
    <header
      data-slot="message-header"
      {...props}
      className={cn(
        "flex max-w-full min-w-0 flex-wrap items-baseline gap-x-2 text-base font-semibold wrap-anywhere",
        className
      )}
    />
  )
}

function MessageFooter({
  className,
  loading,
  loadingLabel = "Sending message",
  children,
  ...props
}: React.ComponentProps<"footer"> & {
  /** Shows a live status while the message is being sent. */
  loading?: boolean
  loadingLabel?: string
}) {
  return (
    <footer
      data-slot="message-footer"
      {...props}
      className={cn(
        "flex max-w-full min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 text-xs wrap-anywhere text-muted-foreground group-data-[align=end]/message:justify-end",
        className
      )}
    >
      {children}
      {loading !== undefined && (
        <output>{loading ? loadingLabel : null}</output>
      )}
    </footer>
  )
}

export {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
}
