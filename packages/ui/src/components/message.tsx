import { cn } from "cn"
import * as React from "react"

import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

function MessageGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-group"
      className={cn("cn-message-group flex min-w-0 flex-col", className)}
      {...props}
    />
  )
}

// Ours: `render`, through renderElement (no hook, as this file has no
// "use client"). Without it the element is upstream's.
function Message({
  className,
  align = "start",
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp & { align?: "start" | "end" }) {
  return renderElement(
    render,
    <div
      data-slot="message"
      data-align={align}
      className={cn(
        "cn-message group/message relative flex w-full min-w-0 data-[align=end]:flex-row-reverse",
        className
      )}
      {...props}
    />
  )
}

function MessageAvatar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-avatar"
      className={cn(
        "cn-message-avatar flex w-fit shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-muted",
        className
      )}
      {...props}
    />
  )
}

function MessageContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-content"
      className={cn(
        "cn-message-content flex w-full min-w-0 flex-col wrap-break-word",
        className
      )}
      {...props}
    />
  )
}

function MessageHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-header"
      className={cn(
        "cn-message-header flex max-w-full min-w-0 items-center",
        className
      )}
      {...props}
    />
  )
}

// Ours: `loading` and `loadingLabel`. The status exists only when `loading` is
// passed, and stays (empty) when it is false, so a change is announced.
function MessageFooter({
  className,
  loading,
  loadingLabel = "Sending message",
  children,
  ...props
}: React.ComponentProps<"div"> & {
  loading?: boolean
  loadingLabel?: string
}) {
  // The footer has no gap. `:first-child` does not see text, so look here.
  const hasContent = React.Children.toArray(children).some(
    (child) => child !== ""
  )

  return (
    <div
      data-slot="message-footer"
      className={cn(
        "cn-message-footer flex max-w-full min-w-0 items-center group-data-[align=end]/message:justify-end",
        className
      )}
      {...props}
    >
      {/* Upstream's `dangerouslySetInnerHTML` allows no children of ours. */}
      {props.dangerouslySetInnerHTML ? (
        children
      ) : (
        <>
          {children}
          {loading !== undefined && (
            <output
              data-slot="message-status"
              className={hasContent ? "not-empty:ms-2" : undefined}
            >
              {loading ? loadingLabel : null}
            </output>
          )}
        </>
      )}
    </div>
  )
}

export {
  MessageGroup,
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
}
