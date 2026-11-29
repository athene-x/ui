import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area"

import { cn } from "@athene-x/ui/lib/utils"

type ScrollAreaProps = Omit<ScrollAreaPrimitive.Root.Props, "className"> & {
  className?: string
  /** Axes that support scrolling. Apply a height or max-height for vertical overflow. */
  orientation?: "vertical" | "horizontal" | "both"
  /** Accessible name for the scrollable region. */
  label?: string
  /** Attributes for the viewport, such as a ref or onScroll handler. */
  viewportProps?: Omit<
    ScrollAreaPrimitive.Viewport.Props,
    "className" | "children"
  > & {
    className?: string
  }
}

function ScrollArea({
  className,
  children,
  orientation = "vertical",
  label,
  viewportProps,
  ...props
}: ScrollAreaProps) {
  const { className: viewportClassName, ...viewportAttributes } =
    viewportProps ?? {}

  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      {...props}
      className={cn("relative min-w-0", className)}
    >
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        role={label ? "region" : undefined}
        aria-label={label}
        {...viewportAttributes}
        className={cn(
          "h-full max-h-[inherit] w-full rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
          orientation === "vertical" && "overflow-x-hidden!",
          orientation === "horizontal" && "overflow-y-hidden!",
          viewportClassName
        )}
      >
        <ScrollAreaPrimitive.Content data-slot="scroll-area-content">
          {children}
        </ScrollAreaPrimitive.Content>
      </ScrollAreaPrimitive.Viewport>
      {orientation !== "horizontal" && <ScrollBar orientation="vertical" />}
      {orientation !== "vertical" && <ScrollBar orientation="horizontal" />}
      {orientation === "both" && <ScrollAreaPrimitive.Corner />}
    </ScrollAreaPrimitive.Root>
  )
}

function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}: Omit<ScrollAreaPrimitive.Scrollbar.Props, "className"> & {
  className?: string
}) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-area-scrollbar"
      data-orientation={orientation}
      orientation={orientation}
      {...props}
      className={cn(
        "flex rounded-full bg-muted p-0.5",
        orientation === "vertical"
          ? "w-3 justify-center"
          : "h-3 flex-col justify-center",
        className
      )}
    >
      <ScrollAreaPrimitive.Thumb
        data-slot="scroll-area-thumb"
        className={cn(
          "shrink-0 cursor-grab rounded-full bg-muted-foreground/75 active:cursor-grabbing forced-colors:bg-[CanvasText]",
          orientation === "vertical" ? "w-full" : "h-full"
        )}
      />
    </ScrollAreaPrimitive.Scrollbar>
  )
}

export { ScrollArea, ScrollBar }
