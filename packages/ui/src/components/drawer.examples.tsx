import { Button } from "@athene-x/ui/components/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@athene-x/ui/components/drawer"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"

// Each example opens its drawer with `defaultOpen`, one at a time, so the
// screenshot shows the drawer.

// `showCloseButton`: an X in the drawer's top corner.
export function WithCloseButton() {
  return (
    <Drawer defaultOpen>
      <DrawerTrigger render={<Button variant="outline" />}>
        Show receipt
      </DrawerTrigger>
      <DrawerContent showCloseButton>
        <DrawerHeader>
          <DrawerTitle>Receipt #1042</DrawerTitle>
          <DrawerDescription>Paid on 12 November 2026.</DrawerDescription>
        </DrawerHeader>
        <DrawerFooter>
          <Button>Download PDF</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

// `spacing="sm"`: the header and footer one step under the style's padding.
export function Compact() {
  return (
    <Drawer defaultOpen>
      <DrawerTrigger render={<Button variant="outline" />}>
        Edit profile
      </DrawerTrigger>
      <DrawerContent spacing="sm">
        <DrawerHeader>
          <DrawerTitle>Edit profile</DrawerTitle>
          <DrawerDescription>
            Make changes to your profile here.
          </DrawerDescription>
        </DrawerHeader>
        <div className="grid gap-2 px-3">
          <Label htmlFor="drawer-name">Name</Label>
          <Input id="drawer-name" defaultValue="Jane Cooper" />
        </div>
        <DrawerFooter>
          <Button>Save changes</Button>
          <DrawerClose render={<Button variant="outline" />}>
            Cancel
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
