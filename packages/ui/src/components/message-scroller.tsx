"use client"

import {
  MessageScroller as MessageScrollerPrimitive,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
} from "@shadcn/react/message-scroller"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

function MessageScrollerProvider(
  props: React.ComponentProps<typeof MessageScrollerPrimitive.Provider>
) {
  return <MessageScrollerPrimitive.Provider {...props} />
}

// Ours: `plain` is upstream's look and has no rule.
const messageScrollerVariants = cva("", {
  variants: {
    appearance: {
      plain: "",
      outline: "cn-message-scroller-appearance-outline",
    },
  },
})

function MessageScroller({
  className,
  appearance,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Root> &
  VariantProps<typeof messageScrollerVariants>) {
  return (
    <MessageScrollerPrimitive.Root
      data-slot="message-scroller"
      data-appearance={appearance === "outline" ? appearance : undefined}
      className={cn(
        "cn-message-scroller group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden",
        messageScrollerVariants({ appearance }),
        className
      )}
      {...props}
    />
  )
}

function MessageScrollerViewport({
  className,
  viewportLabel,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Viewport> & {
  viewportLabel?: string
}) {
  return (
    <MessageScrollerPrimitive.Viewport
      data-slot="message-scroller-viewport"
      aria-label={viewportLabel}
      className={cn(
        "cn-message-scroller-viewport size-full min-h-0 min-w-0 scroll-fade-b scrollbar-thin scrollbar-gutter-stable overflow-y-auto overscroll-contain contain-content data-autoscrolling:scrollbar-thumb-transparent data-autoscrolling:scrollbar-track-transparent data-pending-scroll:invisible",
        className
      )}
      {...props}
    />
  )
}

// Ours: `logLabel`, and `empty` or `emptyLabel` while there are no children.
// The empty element sits beside the log, over the viewport: the primitive
// counts every element inside the content as a message, and one there would
// use up `defaultScrollPosition` before the first message arrives.
function MessageScrollerContent({
  className,
  children,
  logLabel,
  empty,
  emptyLabel,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Content> & {
  logLabel?: string
  empty?: React.ReactNode
  emptyLabel?: string
}) {
  // A boolean, as from `empty={items.length === 0}`, is no node.
  const hasNode = empty != null && typeof empty !== "boolean"
  const showEmpty =
    (hasNode || emptyLabel !== undefined) &&
    React.Children.toArray(children).length === 0
  const Empty = hasNode ? "div" : "p"
  return (
    <>
      <MessageScrollerPrimitive.Content
        data-slot="message-scroller-content"
        aria-label={logLabel}
        className={cn(
          "cn-message-scroller-content flex h-max min-h-full flex-col",
          className
        )}
        {...props}
      >
        {children}
      </MessageScrollerPrimitive.Content>
      {showEmpty && (
        <Empty
          data-slot="message-scroller-empty"
          className="cn-message-scroller-empty absolute inset-0 flex flex-col items-center justify-center-safe text-center wrap-anywhere text-muted-foreground"
        >
          {hasNode ? empty : emptyLabel}
        </Empty>
      )}
    </>
  )
}

function MessageScrollerItem({
  className,
  scrollAnchor = false,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Item>) {
  return (
    <MessageScrollerPrimitive.Item
      data-slot="message-scroller-item"
      scrollAnchor={scrollAnchor}
      className={cn(
        "cn-message-scroller-item min-w-0 shrink-0 [contain-intrinsic-size:auto_10rem] [content-visibility:auto]",
        className
      )}
      {...props}
    />
  )
}

function MessageScrollerButton({
  direction = "end",
  className,
  children,
  render,
  variant = "secondary",
  size = "icon-sm",
  jumpLabel,
  onClick,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Button> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size"> & {
    jumpLabel?: string
  }) {
  return (
    <MessageScrollerPrimitive.Button
      data-slot="message-scroller-button"
      data-direction={direction}
      data-variant={variant}
      data-size={size}
      direction={direction}
      className={cn(
        "cn-message-scroller-button absolute inset-s-1/2 -translate-x-1/2 border-border bg-background text-foreground transition-[translate,scale,opacity] duration-200 hover:bg-muted hover:text-foreground data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=false]:duration-400 data-[active=false]:ease-[cubic-bezier(0.7,0,0.84,0)] data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[active=true]:ease-[cubic-bezier(0.23,1,0.32,1)] data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180",
        className
      )}
      render={render ?? <Button variant={variant} size={size} />}
      // Ours (a11y fix): the primitive blurs the button before it scrolls,
      // which would drop the focus to the page; the viewport takes it first.
      onClick={(event) => {
        onClick?.(event)
        const button = event.currentTarget
        if (event.defaultPrevented || !button.matches(":focus")) return
        button
          .closest('[data-slot="message-scroller"]')
          ?.querySelector<HTMLElement>(
            '[data-slot="message-scroller-viewport"]'
          )
          ?.focus({ preventScroll: true })
      }}
      {...props}
    >
      {children ?? (
        <>
          <IconPlaceholder
            lucide="ArrowDownIcon"
            tabler="IconArrowDown"
            hugeicons="ArrowDown02Icon"
            phosphor="ArrowDownIcon"
            remixicon="RiArrowDownLine"
          />
          <span className="sr-only">
            {jumpLabel ??
              (direction === "end" ? "Scroll to end" : "Scroll to start")}
          </span>
        </>
      )}
    </MessageScrollerPrimitive.Button>
  )
}

export {
  MessageScrollerProvider,
  MessageScroller,
  MessageScrollerViewport,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerButton,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
}
