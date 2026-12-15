import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from "@athene-x/ui/components/menubar"

function Menus() {
  return (
    <>
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>New tab</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>Edit</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>Undo</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>View</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>Zoom in</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </>
  )
}

// `size="lg"`: the bar and its triggers one step taller than the style's.
export function Sizes() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <p className="text-sm text-muted-foreground">Default</p>
        <Menubar aria-label="Default menu bar" className="w-fit">
          <Menus />
        </Menubar>
      </div>
      <div className="grid gap-2">
        <p className="text-sm text-muted-foreground">Large</p>
        <Menubar size="lg" aria-label="Large menu bar" className="w-fit">
          <Menus />
        </Menubar>
      </div>
    </div>
  )
}

// `spacing="sm"` on a menu's content: every row one step shorter. Opened
// with `defaultOpen`, below its trigger.
export function Compact() {
  return (
    <div className="grid h-72 content-start justify-items-start gap-2">
      <p className="text-sm text-muted-foreground">Compact rows</p>
      <Menubar aria-label="Editor" className="w-fit">
        <MenubarMenu defaultOpen>
          <MenubarTrigger>File</MenubarTrigger>
          <MenubarContent spacing="sm" className="w-56">
            <MenubarItem>
              New tab <MenubarShortcut>⌘T</MenubarShortcut>
            </MenubarItem>
            <MenubarItem>
              New window <MenubarShortcut>⌘N</MenubarShortcut>
            </MenubarItem>
            <MenubarSeparator />
            <MenubarCheckboxItem checked>Show bookmarks</MenubarCheckboxItem>
            <MenubarItem>Print</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>Edit</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>Undo</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
    </div>
  )
}
