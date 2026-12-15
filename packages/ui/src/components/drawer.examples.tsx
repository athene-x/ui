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
        <div className="p-4">
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt>Team plan, November</dt>
            <dd className="text-end">฿1,200.00</dd>
            <dt>VAT 7%</dt>
            <dd className="text-end">฿84.00</dd>
            <dt className="font-medium">Total</dt>
            <dd className="text-end font-medium">฿1,284.00</dd>
          </dl>
        </div>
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
        {/* The body pads itself as upstream's drawer example does, one step
            under its p-4 to match spacing="sm". */}
        <div className="grid gap-2 p-3">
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
