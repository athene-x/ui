import { Menu as MenuPrimitive } from "@base-ui/react/menu"
import { IconCheck, IconChevronRight } from "@tabler/icons-react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

const DropdownMenu = MenuPrimitive.Root
const DropdownMenuSub = MenuPrimitive.SubmenuRoot

type ClassName = { className?: string }

function DropdownMenuPortal({
  className,
  ...props
}: Omit<MenuPrimitive.Portal.Props, "className"> & ClassName) {
  return (
    <MenuPrimitive.Portal
      data-slot="dropdown-menu-portal"
      {...props}
      className={cn(className)}
    />
  )
}

function DropdownMenuTrigger<Payload = unknown>({
  className,
  ...props
}: Omit<MenuPrimitive.Trigger.Props<Payload>, "className"> &
  ClassName & {
    ref?: React.Ref<HTMLElement>
  }) {
  return (
    <MenuPrimitive.Trigger<Payload>
      data-slot="dropdown-menu-trigger"
      {...props}
      className={cn(className)}
    />
  )
}

type DropdownMenuContentProps = Omit<MenuPrimitive.Popup.Props, "className"> &
  Pick<
    MenuPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "collisionPadding"
  > &
  ClassName & {
    /** Density of the menu rows. */
    size?: "sm" | "default"
    /** Portal target. Defaults to the document body. */
    container?: MenuPrimitive.Portal.Props["container"]
  }

function DropdownMenuContent({
  align = "start",
  alignOffset,
  side = "bottom",
  sideOffset = 6,
  collisionPadding = 12,
  className,
  size = "default",
  container,
  ...props
}: DropdownMenuContentProps) {
  return (
    <DropdownMenuPortal container={container}>
      <MenuPrimitive.Positioner
        data-slot="dropdown-menu-positioner"
        className="isolate z-50 outline-none data-anchor-hidden:invisible"
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          data-size={size}
          {...props}
          className={cn(
            "group/menu max-h-(--available-height) max-w-(--available-width) min-w-[min(10rem,var(--available-width))] origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg border-(length:--surface-border-width) border-border bg-popover text-sm text-popover-foreground shadow-(--popup-shadow) outline-none",
            "data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 data-[instant]:transition-none motion-safe:transition-[opacity,scale] motion-safe:duration-150",
            size === "sm" ? "p-1" : "p-2",
            className
          )}
        />
      </MenuPrimitive.Positioner>
    </DropdownMenuPortal>
  )
}

function DropdownMenuGroup({
  className,
  ...props
}: Omit<MenuPrimitive.Group.Props, "className"> & ClassName) {
  return (
    <MenuPrimitive.Group
      data-slot="dropdown-menu-group"
      {...props}
      className={cn(className)}
    />
  )
}

type Inset = {
  /** Indent to align with items that have a leading icon. */
  inset?: boolean
}

function DropdownMenuLabel({
  className,
  inset,
  ...props
}: Omit<MenuPrimitive.GroupLabel.Props, "className"> & ClassName & Inset) {
  return (
    <MenuPrimitive.GroupLabel
      data-slot="dropdown-menu-label"
      data-inset={inset || undefined}
      {...props}
      className={cn(
        "px-2.5 py-1.5 text-xs font-medium wrap-anywhere text-muted-foreground data-inset:ps-8.5",
        className
      )}
    />
  )
}

const itemClassName =
  "relative flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 py-1.5 text-sm/relaxed wrap-anywhere outline-none select-none group-data-[size=sm]/menu:min-h-8 data-inset:ps-8.5 data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50 [&>svg]:pointer-events-none [&>svg]:size-4 [&>svg]:shrink-0"

type MenuTone = "default" | "destructive"

function DropdownMenuItem({
  className,
  inset,
  variant,
  tone = variant ?? "default",
  ...props
}: Omit<MenuPrimitive.Item.Props, "className"> &
  ClassName &
  Inset & {
    /** Emphasize an action that removes data or access. */
    tone?: MenuTone
    /** @deprecated Use `tone` instead. */
    variant?: MenuTone
  }) {
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset || undefined}
      data-tone={tone}
      data-variant={tone}
      {...props}
      className={cn(
        itemClassName,
        "data-[tone=destructive]:text-destructive data-[tone=destructive]:data-highlighted:bg-destructive/10 dark:data-[tone=destructive]:data-highlighted:bg-destructive/20",
        className
      )}
    />
  )
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: Omit<MenuPrimitive.SubmenuTrigger.Props, "className"> & ClassName & Inset) {
  return (
    <MenuPrimitive.SubmenuTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset || undefined}
      {...props}
      className={cn(
        itemClassName,
        "data-popup-open:bg-accent data-popup-open:text-accent-foreground",
        className
      )}
    >
      {children}
      <IconChevronRight aria-hidden="true" className="ms-auto rtl:rotate-180" />
    </MenuPrimitive.SubmenuTrigger>
  )
}

function DropdownMenuSubContent({
  side = "inline-end",
  sideOffset = 4,
  ...props
}: DropdownMenuContentProps) {
  return (
    <DropdownMenuContent
      data-slot="dropdown-menu-sub-content"
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  )
}

const indicatorClassName =
  "pointer-events-none absolute end-2.5 flex items-center justify-center"

function DropdownMenuCheckboxItem({
  className,
  children,
  inset,
  ...props
}: Omit<MenuPrimitive.CheckboxItem.Props, "className"> & ClassName & Inset) {
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset={inset || undefined}
      {...props}
      className={cn(itemClassName, "pe-8.5", className)}
    >
      {children}
      <MenuPrimitive.CheckboxItemIndicator className={indicatorClassName}>
        <IconCheck aria-hidden="true" className="size-4" />
      </MenuPrimitive.CheckboxItemIndicator>
    </MenuPrimitive.CheckboxItem>
  )
}

function DropdownMenuRadioGroup({
  className,
  ...props
}: Omit<MenuPrimitive.RadioGroup.Props, "className"> & ClassName) {
  return (
    <MenuPrimitive.RadioGroup
      data-slot="dropdown-menu-radio-group"
      {...props}
      className={cn(className)}
    />
  )
}

function DropdownMenuRadioItem({
  className,
  children,
  inset,
  ...props
}: Omit<MenuPrimitive.RadioItem.Props, "className"> & ClassName & Inset) {
  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset={inset || undefined}
      {...props}
      className={cn(itemClassName, "pe-8.5", className)}
    >
      {children}
      <MenuPrimitive.RadioItemIndicator className={indicatorClassName}>
        <IconCheck aria-hidden="true" className="size-4" />
      </MenuPrimitive.RadioItemIndicator>
    </MenuPrimitive.RadioItem>
  )
}

function DropdownMenuSeparator({
  className,
  ...props
}: Omit<MenuPrimitive.Separator.Props, "className"> & ClassName) {
  return (
    <MenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      {...props}
      className={cn("my-1 h-px bg-border", className)}
    />
  )
}

function DropdownMenuShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      {...props}
      className={cn(
        "ms-auto ps-2 text-xs whitespace-nowrap opacity-80",
        className
      )}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
}
