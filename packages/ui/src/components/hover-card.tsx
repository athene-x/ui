import { PreviewCard } from "@base-ui/react/preview-card"

import { cn } from "@athene-x/ui/lib/utils"

function HoverCard<Payload = unknown>(props: PreviewCard.Root.Props<Payload>) {
  return <PreviewCard.Root<Payload> {...props} />
}

/** A link to the full content. Use `href` or render a link that supplies it. */
function HoverCardTrigger<Payload = unknown>({
  className,
  render,
  ...props
}: Omit<PreviewCard.Trigger.Props<Payload>, "className"> & {
  className?: string
}) {
  return (
    <PreviewCard.Trigger<Payload>
      data-slot="hover-card-trigger"
      render={render}
      {...props}
      className={cn(
        !render &&
          "rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
    />
  )
}

type HoverCardContentProps = Omit<PreviewCard.Popup.Props, "className"> &
  Pick<
    PreviewCard.Positioner.Props,
    | "align"
    | "alignOffset"
    | "anchor"
    | "collisionPadding"
    | "side"
    | "sideOffset"
  > & {
    className?: string
    /** Padding density of the preview. */
    size?: "sm" | "default"
    /** Where to append the portal. Defaults to the document body. */
    container?: PreviewCard.Portal.Props["container"]
    /** Keep the preview mounted while closed. */
    keepMounted?: boolean
  }

/** A visual summary of the link destination. Put essential information and actions at that destination. */
function HoverCardContent({
  className,
  children,
  render,
  align = "center",
  alignOffset,
  anchor,
  collisionPadding = 12,
  side = "bottom",
  sideOffset = 8,
  size = "default",
  container,
  keepMounted,
  ...props
}: HoverCardContentProps) {
  if (
    !render &&
    (children == null ||
      typeof children === "boolean" ||
      (typeof children === "string" && children.trim() === ""))
  ) {
    return null
  }

  return (
    <PreviewCard.Portal container={container} keepMounted={keepMounted}>
      <PreviewCard.Positioner
        data-slot="hover-card-positioner"
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        collisionPadding={collisionPadding}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50 data-anchor-hidden:invisible"
      >
        <PreviewCard.Popup
          data-slot="hover-card-content"
          data-size={size}
          render={render}
          {...props}
          aria-hidden="true"
          className={cn(
            "flex max-h-(--available-height) w-72 max-w-(--available-width) origin-(--transform-origin) flex-col gap-2 overflow-auto rounded-lg border-(length:--surface-border-width) border-border bg-popover text-sm/relaxed wrap-anywhere text-popover-foreground shadow-(--popup-shadow)",
            "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 data-[instant]:transition-none motion-safe:transition-[opacity,scale] motion-safe:duration-150 motion-reduce:transition-none",
            size === "sm" ? "p-4" : "p-6",
            className
          )}
        >
          {children}
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  )
}

export { HoverCard, HoverCardContent, HoverCardTrigger }
