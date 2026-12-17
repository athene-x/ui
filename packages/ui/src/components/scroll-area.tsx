"use client"

import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area"
import { cn } from "cn"
import * as React from "react"

function ScrollArea({
  className,
  children,
  orientation,
  regionLabel,
  viewportProps: { className: viewportClassName, ...viewportProps } = {},
  ...props
}: ScrollAreaPrimitive.Root.Props & {
  /** The axes that scroll. Without it the area is upstream's. */
  orientation?: "vertical" | "horizontal" | "both"
  /** Makes the viewport a region with this accessible name. */
  regionLabel?: string
  /** Props of the viewport, such as `ref` and `onScroll`. */
  viewportProps?: Omit<
    ScrollAreaPrimitive.Viewport.Props,
    "children" | "className"
  > & { className?: string }
}) {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className={cn("cn-scroll-area relative", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        {...(regionLabel && { role: "region", "aria-label": regionLabel })}
        {...viewportProps}
        className={cn(
          "cn-scroll-area-viewport size-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1",
          // Base UI sets `overflow: scroll` inline, hence the `!`.
          orientation === "vertical" && "overflow-x-hidden!",
          orientation === "horizontal" && "overflow-y-hidden!",
          viewportClassName
        )}
      >
        {orientation === "horizontal" || orientation === "both" ? (
          <ScrollAreaPrimitive.Content data-slot="scroll-area-content">
            {children}
          </ScrollAreaPrimitive.Content>
        ) : (
          children
        )}
      </ScrollAreaPrimitive.Viewport>
      {orientation !== "horizontal" && <ScrollBar />}
      {(orientation === "horizontal" || orientation === "both") && (
        <ScrollBar orientation="horizontal" />
      )}
      {(orientation === undefined || orientation === "both") && (
        <ScrollAreaPrimitive.Corner />
      )}
    </ScrollAreaPrimitive.Root>
  )
}

function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}: ScrollAreaPrimitive.Scrollbar.Props) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-area-scrollbar"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        "cn-scroll-area-scrollbar flex touch-none p-px transition-colors select-none",
        className
      )}
      {...props}
    >
      <ScrollAreaPrimitive.Thumb
        data-slot="scroll-area-thumb"
        className="cn-scroll-area-thumb relative flex-1 bg-border"
      />
    </ScrollAreaPrimitive.Scrollbar>
  )
}

export { ScrollArea, ScrollBar }
