import { NavigationMenu as NavigationMenuPrimitive } from "@base-ui/react/navigation-menu"
import { IconChevronDown } from "@tabler/icons-react"

import { cn } from "@athene-x/ui/lib/utils"

type ClassName = { className?: string }

function NavigationMenu<Value = unknown>({
  align = "start",
  className,
  children,
  orientation = "horizontal",
  positioner,
  ...props
}: Omit<NavigationMenuPrimitive.Root.Props<Value>, "className"> &
  Pick<NavigationMenuPrimitive.Positioner.Props, "align"> &
  ClassName & {
    /** Configure the portaled popup, or pass false to render a custom positioner. */
    positioner?: NavigationMenuPositionerProps | false
  }) {
  return (
    <NavigationMenuPrimitive.Root<Value>
      data-slot="navigation-menu"
      data-orientation={orientation}
      orientation={orientation}
      {...props}
      className={cn("group/navigation-menu relative max-w-full", className)}
    >
      {children}
      {positioner !== false && (
        <NavigationMenuPositioner
          align={align}
          side={orientation === "vertical" ? "inline-end" : "bottom"}
          {...positioner}
        />
      )}
    </NavigationMenuPrimitive.Root>
  )
}

function NavigationMenuList({
  className,
  ...props
}: Omit<NavigationMenuPrimitive.List.Props, "className"> & ClassName) {
  return (
    <NavigationMenuPrimitive.List
      data-slot="navigation-menu-list"
      {...props}
      className={cn(
        "flex flex-wrap items-center gap-1 group-data-[orientation=vertical]/navigation-menu:flex-col group-data-[orientation=vertical]/navigation-menu:items-stretch",
        className
      )}
    />
  )
}

function NavigationMenuItem({
  className,
  ...props
}: Omit<NavigationMenuPrimitive.Item.Props, "className"> & ClassName) {
  return (
    <NavigationMenuPrimitive.Item
      data-slot="navigation-menu-item"
      {...props}
      className={cn("min-w-0", className)}
    />
  )
}

function navigationMenuTriggerStyle() {
  return "inline-flex min-h-9 max-w-full items-center justify-between gap-2 rounded-md px-3 py-1 text-start text-sm/relaxed font-(weight:--control-font-weight) wrap-anywhere outline-none hover:not-data-disabled:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 data-popup-open:bg-muted data-disabled:opacity-50 motion-safe:transition-colors group-data-[orientation=vertical]/navigation-menu:w-full"
}

function NavigationMenuTrigger({
  className,
  children,
  ...props
}: Omit<NavigationMenuPrimitive.Trigger.Props, "className"> & ClassName) {
  return (
    <NavigationMenuPrimitive.Trigger
      data-slot="navigation-menu-trigger"
      {...props}
      className={cn(navigationMenuTriggerStyle(), className)}
    >
      {children}
      <NavigationMenuIndicator />
    </NavigationMenuPrimitive.Trigger>
  )
}

function NavigationMenuContent({
  className,
  ...props
}: Omit<NavigationMenuPrimitive.Content.Props, "className"> & ClassName) {
  return (
    <NavigationMenuPrimitive.Content
      data-slot="navigation-menu-content"
      {...props}
      className={cn(
        "grid w-max max-w-[min(24rem,var(--available-width))] min-w-[min(14rem,var(--available-width))] gap-1 p-2 text-sm",
        "data-ending-style:opacity-0 data-starting-style:opacity-0 motion-safe:transition-opacity motion-safe:duration-150",
        className
      )}
    />
  )
}

type NavigationMenuPositionerProps = Omit<
  NavigationMenuPrimitive.Positioner.Props,
  "className" | "children"
> &
  ClassName & {
    /** Accessible name for the portaled navigation landmark. */
    popupLabel?: string
    /** Where to append the portal. Defaults to the document body. */
    container?: NavigationMenuPrimitive.Portal.Props["container"]
  }

function NavigationMenuPositioner({
  className,
  side = "bottom",
  sideOffset = 8,
  align = "start",
  collisionPadding = 12,
  popupLabel = "Navigation links",
  container,
  ...props
}: NavigationMenuPositionerProps) {
  return (
    <NavigationMenuPrimitive.Portal container={container}>
      <NavigationMenuPrimitive.Positioner
        data-slot="navigation-menu-positioner"
        side={side}
        sideOffset={sideOffset}
        align={align}
        collisionPadding={collisionPadding}
        {...props}
        className={cn(
          "isolate z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) data-anchor-hidden:invisible",
          "before:absolute before:content-[''] data-[side=bottom]:before:inset-x-0 data-[side=bottom]:before:bottom-full data-[side=bottom]:before:h-2 data-[side=left]:before:inset-y-0 data-[side=left]:before:left-full data-[side=left]:before:w-2 data-[side=right]:before:inset-y-0 data-[side=right]:before:right-full data-[side=right]:before:w-2 data-[side=top]:before:inset-x-0 data-[side=top]:before:top-full data-[side=top]:before:h-2",
          // Base UI reports a logical side when one was requested, which the
          // vertical orientation does.
          "data-[side=inline-end]:before:inset-y-0 data-[side=inline-end]:before:end-full data-[side=inline-end]:before:w-2 data-[side=inline-start]:before:inset-y-0 data-[side=inline-start]:before:start-full data-[side=inline-start]:before:w-2",
          className
        )}
      >
        <NavigationMenuPrimitive.Popup
          data-slot="navigation-menu-popup"
          aria-label={popupLabel}
          className="relative h-(--popup-height) max-h-(--available-height) w-(--popup-width) max-w-(--available-width) origin-(--transform-origin) rounded-lg border-(length:--surface-border-width) border-border bg-popover text-popover-foreground shadow-(--popup-shadow) outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-safe:transition-[opacity,scale,width,height] motion-safe:duration-150"
        >
          <NavigationMenuPrimitive.Viewport className="relative size-full overflow-auto rounded-[inherit]" />
        </NavigationMenuPrimitive.Popup>
      </NavigationMenuPrimitive.Positioner>
    </NavigationMenuPrimitive.Portal>
  )
}

function NavigationMenuLink({
  className,
  closeOnClick = true,
  ...props
}: Omit<NavigationMenuPrimitive.Link.Props, "className"> & ClassName) {
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      closeOnClick={closeOnClick}
      {...props}
      className={cn(
        "flex min-h-9 min-w-0 items-center gap-2 rounded-md px-3 py-1 text-sm/relaxed wrap-anywhere outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset data-active:bg-muted data-active:font-semibold [&>svg]:size-4 [&>svg]:shrink-0",
        className
      )}
    />
  )
}

function NavigationMenuIndicator({
  className,
  children = <IconChevronDown className="size-4" />,
  ...props
}: Omit<NavigationMenuPrimitive.Icon.Props, "className"> & ClassName) {
  return (
    <NavigationMenuPrimitive.Icon
      data-slot="navigation-menu-indicator"
      {...props}
      aria-hidden="true"
      className={cn(
        "shrink-0 text-muted-foreground data-popup-open:rotate-180 motion-safe:transition-transform",
        className
      )}
    >
      {children}
    </NavigationMenuPrimitive.Icon>
  )
}

export {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPositioner,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
}
