import { Button } from "@athene-x/ui/components/button"
import { Card, CardContent } from "@athene-x/ui/components/card"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandLoading,
  CommandShortcut,
} from "@athene-x/ui/components/command"

function Actions() {
  return (
    <>
      <CommandEmpty emptyLabel="No commands found" />
      <CommandGroup heading="Workspace">
        <CommandItem>
          Open dashboard <CommandShortcut>G D</CommandShortcut>
        </CommandItem>
        <CommandItem>
          New customer <CommandShortcut>N C</CommandShortcut>
        </CommandItem>
        <CommandItem>Invite a teammate</CommandItem>
      </CommandGroup>
    </>
  )
}

// `spacing="sm"`: items one step shorter than the style's.
export function Compact() {
  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">Compact items</p>
      <Card className="w-80 p-0">
        <CardContent className="p-0">
          <Command spacing="sm" label="Workspace actions">
            <CommandInput placeholder="Type a command" />
            <CommandList>
              <Actions />
            </CommandList>
          </Command>
        </CardContent>
      </Card>
    </div>
  )
}

// `emptyLabel`: the message when nothing matches. Text in `CommandEmpty` is
// read as a disabled option of the list.
export function Empty() {
  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">Nothing matches</p>
      <Card className="w-80 p-0">
        <CardContent className="p-0">
          <Command label="Search customers">
            <CommandInput placeholder="Search customers" />
            <CommandList>
              <CommandEmpty emptyLabel="No customers found" />
            </CommandList>
          </Command>
        </CardContent>
      </Card>
    </div>
  )
}

// `CommandLoading` (`loadingLabel`): a progress line while results arrive,
// beside the list, not in it.
export function Loading() {
  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">Results on their way</p>
      <Card className="w-80 p-0">
        <CardContent className="p-0">
          <Command label="Search orders">
            <CommandInput placeholder="Search orders" />
            <CommandList aria-busy="true" />
            <CommandLoading loadingLabel="Loading orders" />
          </Command>
        </CardContent>
      </Card>
    </div>
  )
}

// `CommandDialog` with a `trigger` (focus returns to it on close), a `width`
// and a close button. Opened with `defaultOpen`.
export function InDialog() {
  return (
    <CommandDialog
      defaultOpen
      trigger={<Button variant="outline">Search</Button>}
      width="lg"
      showCloseButton
    >
      <Command label="Search the workspace">
        <CommandInput placeholder="Type a command" />
        <CommandList>
          <Actions />
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
