import { Button } from "@athene-x/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@athene-x/ui/components/dropdown-menu"

// `spacing="sm"`: every row one step shorter than the style's, for a long
// menu. Opened with `defaultOpen`, below its trigger, so the screenshot shows
// both.
export function Compact() {
  return (
    <div className="grid h-80 content-start justify-items-start gap-2">
      <p className="text-sm text-muted-foreground">Compact rows</p>
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger render={<Button variant="outline" />}>
          Customer actions
        </DropdownMenuTrigger>
        <DropdownMenuContent spacing="sm" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Manage customer</DropdownMenuLabel>
            <DropdownMenuItem>
              Open profile
              <DropdownMenuShortcut>⌘O</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>Send invoice</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked>
            Show in list
          </DropdownMenuCheckboxItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Move to</DropdownMenuSubTrigger>
            <DropdownMenuSubContent spacing="sm">
              <DropdownMenuItem>Active</DropdownMenuItem>
              <DropdownMenuItem>Archived</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
