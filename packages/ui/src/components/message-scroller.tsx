"use client"

import {
  MessageScroller as Primitive,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
} from "@shadcn/react/message-scroller"
import { IconArrowDown, IconArrowUp } from "@tabler/icons-react"
import { Children } from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { cn } from "@athene-x/ui/lib/utils"

const MessageScrollerProvider = Primitive.Provider

function MessageScroller({
  className,
  variant = "outline",
  ...props
}: React.ComponentProps<typeof Primitive.Root> & {
  /** Surface around the viewport. Give the scroller or its parent a bounded height. */
  variant?: "outline" | "plain"
}) {
  return (
    <Primitive.Root
      data-slot="message-scroller"
      data-variant={variant}
      {...props}
      className={cn(
        "relative flex size-full min-h-0 min-w-0 flex-col",
        variant === "outline" &&
          "rounded-xl border-(length:--surface-border-width) border-border bg-card text-card-foreground shadow-(--surface-shadow)",
        className
      )}
    />
  )
}

function MessageScrollerViewport({
  className,
  viewportLabel = "Messages",
  ...props
}: React.ComponentProps<typeof Primitive.Viewport> & {
  /** Accessible name of the keyboard-scrollable viewport. */
  viewportLabel?: string
}) {
  return (
    <Primitive.Viewport
      aria-label={viewportLabel}
      data-slot="message-scroller-viewport"
      {...props}
      className={cn(
        "size-full min-h-0 min-w-0 [scrollbar-gutter:stable] overflow-y-auto overscroll-y-contain rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset data-pending-scroll:invisible",
        className
      )}
    />
  )
}

function MessageScrollerContent({
  className,
  children,
  empty = Children.count(children) === 0,
  emptyLabel = "No messages yet",
  logLabel = "Conversation updates",
  ...props
}: React.ComponentProps<typeof Primitive.Content> & {
  /** Displays the empty message. Defaults to true when there are no children, including an empty array. */
  empty?: boolean
  emptyLabel?: string
  /** Accessible name of the live message log. */
  logLabel?: string
}) {
  return (
    <Primitive.Content
      aria-label={logLabel}
      data-slot="message-scroller-content"
      {...props}
      className={cn(
        "flex min-h-full min-w-0 flex-col gap-4 p-4 sm:p-6",
        className
      )}
    >
      {empty ? (
        <p className="m-auto text-center text-sm wrap-anywhere text-muted-foreground">
          {emptyLabel}
        </p>
      ) : (
        children
      )}
    </Primitive.Content>
  )
}

function MessageScrollerItem({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item
      data-slot="message-scroller-item"
      {...props}
      className={cn("min-w-0 shrink-0", className)}
    />
  )
}

function MessageScrollerButton({
  direction = "end",
  behavior = "smooth",
  className,
  children,
  render,
  variant = "secondary",
  size = "icon",
  jumpLabel,
  onClick,
  ...props
}: React.ComponentProps<typeof Primitive.Button> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size"> & {
    /** Accessible name of the jump control. */
    jumpLabel?: string
  }) {
  const { scrollToStart, scrollToEnd } = useMessageScroller()
  const label =
    jumpLabel ??
    (direction === "start" ? "Jump to first message" : "Jump to latest message")
  const Arrow = direction === "start" ? IconArrowUp : IconArrowDown

  return (
    <Primitive.Button
      aria-label={label}
      direction={direction}
      data-slot="message-scroller-button"
      data-direction={direction}
      {...props}
      render={render ?? <Button variant={variant} size={size} />}
      className={cn(
        "absolute end-4 z-10 rounded-full data-[active=false]:hidden data-[direction=end]:bottom-4 data-[direction=start]:top-4 motion-reduce:transition-none",
        className
      )}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        // The primitive blurs a jump button before scrolling. Focus the viewport instead.
        event.preventDefault()
        const root = event.currentTarget.closest(
          '[data-slot="message-scroller"]'
        )
        root
          ?.querySelector<HTMLElement>(
            '[data-slot="message-scroller-viewport"]'
          )
          ?.focus({ preventScroll: true })
        const scroll = direction === "start" ? scrollToStart : scrollToEnd
        scroll({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "instant"
            : behavior,
        })
      }}
    >
      {children ?? <Arrow aria-hidden="true" />}
    </Primitive.Button>
  )
}

export {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
}
