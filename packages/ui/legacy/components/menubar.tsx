import { Menubar as MenubarPrimitive } from "@base-ui/react/menubar"
import type * as React from "react"

import {
  DropdownMenu as MenubarMenu,
  DropdownMenuCheckboxItem as MenubarCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup as MenubarGroup,
  DropdownMenuItem as MenubarItem,
  DropdownMenuLabel as MenubarLabel,
  DropdownMenuPortal as MenubarPortal,
  DropdownMenuRadioGroup as MenubarRadioGroup,
  DropdownMenuRadioItem as MenubarRadioItem,
  DropdownMenuSeparator as MenubarSeparator,
  DropdownMenuShortcut as MenubarShortcut,
  DropdownMenuSub as MenubarSub,
  DropdownMenuSubContent as MenubarSubContent,
  DropdownMenuSubTrigger as MenubarSubTrigger,
  DropdownMenuTrigger,
} from "@athene-x/ui/components/dropdown-menu"
import { cn } from "@athene-x/ui/lib/utils"

function Menubar({
  className,
  size = "default",
  ...props
}: Omit<MenubarPrimitive.Props, "className"> & {
  className?: string
  /** Height of the menu triggers. */
  size?: "sm" | "default"
}) {
  return (
    <MenubarPrimitive
      data-slot="menubar"
      data-size={size}
      {...props}
      className={cn(
        "group/menubar inline-flex w-fit max-w-full min-w-0 flex-wrap items-center gap-1 rounded-lg border-(length:--control-border-width) border-border bg-background p-1 text-sm text-foreground shadow-(--control-shadow) data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        className
      )}
    />
  )
}

function MenubarTrigger<Payload = unknown>({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuTrigger<Payload>>) {
  return (
    <DropdownMenuTrigger<Payload>
      data-slot="menubar-trigger"
      {...props}
      className={cn(
        "inline-flex min-h-9 min-w-0 items-center justify-start rounded-md px-3 py-1 text-start text-sm/relaxed font-(weight:--control-font-weight) wrap-anywhere outline-none group-data-[size=sm]/menubar:min-h-8 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 aria-disabled:opacity-50 data-popup-open:bg-muted motion-safe:transition-colors",
        className
      )}
    />
  )
}

function MenubarContent(
  props: React.ComponentProps<typeof DropdownMenuContent>
) {
  return <DropdownMenuContent data-slot="menubar-content" {...props} />
}

export {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarPortal,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
}
