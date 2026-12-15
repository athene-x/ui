import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@athene-x/ui/components/context-menu"

// `spacing="sm"`: every row one step shorter than the style's. Opened with
// `defaultOpen`: with no right-click to place it, Base UI anchors the menu at
// the viewport's top left corner, here over the area's corner. The caption
// sits under the area, clear of the menu.
export function Compact() {
  return (
    <div className="grid w-full max-w-2xl gap-2">
      <ContextMenu defaultOpen>
        <ContextMenuTrigger className="flex h-64 w-full items-center justify-center rounded-lg border border-dashed text-sm">
          Right click here
        </ContextMenuTrigger>
        <ContextMenuContent spacing="sm" className="w-56">
          <ContextMenuGroup>
            <ContextMenuLabel>File</ContextMenuLabel>
            <ContextMenuItem>
              Rename
              <ContextMenuShortcut>F2</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem>Duplicate</ContextMenuItem>
          </ContextMenuGroup>
          <ContextMenuSeparator />
          <ContextMenuCheckboxItem checked>Pinned</ContextMenuCheckboxItem>
          <ContextMenuSub>
            <ContextMenuSubTrigger>Share</ContextMenuSubTrigger>
            <ContextMenuSubContent spacing="sm">
              <ContextMenuItem>Copy link</ContextMenuItem>
              <ContextMenuItem>Email</ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
        </ContextMenuContent>
      </ContextMenu>
      <p className="text-sm text-muted-foreground">
        Compact rows, opened by a right-click
      </p>
    </div>
  )
}
