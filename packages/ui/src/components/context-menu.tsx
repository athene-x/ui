import { ContextMenu as ContextMenuPrimitive } from "@base-ui/react/context-menu"
import type * as React from "react"

import {
  DropdownMenuCheckboxItem as ContextMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup as ContextMenuGroup,
  DropdownMenuItem as ContextMenuItem,
  DropdownMenuLabel as ContextMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup as ContextMenuRadioGroup,
  DropdownMenuRadioItem as ContextMenuRadioItem,
  DropdownMenuSeparator as ContextMenuSeparator,
  DropdownMenuShortcut as ContextMenuShortcut,
  DropdownMenuSub as ContextMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger as ContextMenuSubTrigger,
} from "@athene-x/ui/components/dropdown-menu"
import { cn } from "@athene-x/ui/lib/utils"

const ContextMenu = ContextMenuPrimitive.Root

/** An area for secondary access to actions. Provide a visible way to run the same actions. */
function ContextMenuTrigger({
  className,
  ...props
}: Omit<ContextMenuPrimitive.Trigger.Props, "className"> & {
  className?: string
}) {
  return (
    <ContextMenuPrimitive.Trigger
      data-slot="context-menu-trigger"
      {...props}
      className={cn(className)}
    />
  )
}

function ContextMenuPortal(
  props: React.ComponentProps<typeof DropdownMenuPortal>
) {
  return <DropdownMenuPortal data-slot="context-menu-portal" {...props} />
}

function ContextMenuContent({
  side = "inline-end",
  sideOffset = 2,
  ...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
  return (
    <DropdownMenuContent
      data-slot="context-menu-content"
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  )
}

function ContextMenuSubContent(
  props: React.ComponentProps<typeof DropdownMenuSubContent>
) {
  return (
    <DropdownMenuSubContent data-slot="context-menu-sub-content" {...props} />
  )
}

export {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuPortal,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
}
