import { Button } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@athene-x/ui/components/sheet"

// Each example opens its sheet with `defaultOpen`, one at a time, so the
// screenshot shows the sheet.

const messages = Array.from({ length: 30 }, (_, index) => (
  <li key={index}>
    Message {index + 1}: the invoice for order #{1040 + index} was sent to the
    customer.
  </li>
))

// `SheetBody` scrolls between a fixed header and footer, so the sheet stays
// on the screen however long its content is.
export function ScrollingBody() {
  return (
    <Sheet defaultOpen>
      <SheetTrigger render={<Button variant="outline" />}>
        Show activity
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Activity</SheetTitle>
          <SheetDescription>The last 30 events.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <ol className="grid gap-4">{messages}</ol>
        </SheetBody>
        <SheetFooter>
          <SheetClose render={<Button variant="outline" />}>Done</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

// `spacing="sm"`: the header, body and footer one step under the style's
// padding.
export function Compact() {
  return (
    <Sheet defaultOpen>
      <SheetTrigger render={<Button variant="outline" />}>
        Edit profile
      </SheetTrigger>
      <SheetContent spacing="sm">
        <SheetHeader>
          <SheetTitle>Edit profile</SheetTitle>
          <SheetDescription>
            Make changes to your profile here.
          </SheetDescription>
        </SheetHeader>
        <SheetBody className="grid content-start gap-4">
          <div className="grid gap-2">
            <Label htmlFor="sheet-name">Name</Label>
            <Input id="sheet-name" defaultValue="Jane Cooper" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sheet-email">Email</Label>
            <Input id="sheet-email" defaultValue="jane@example.com" />
          </div>
        </SheetBody>
        <SheetFooter>
          <Button>Save changes</Button>
          <SheetClose render={<Button variant="outline" />}>Cancel</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

// `showOverlay={false}` on a sheet that is not modal: the page beside it
// stays in view and in reach.
export function WithoutOverlay() {
  return (
    <div className="flex flex-col items-start gap-4">
      <Sheet defaultOpen modal={false} disablePointerDismissal>
        <SheetTrigger render={<Button variant="outline" />}>
          Show filters
        </SheetTrigger>
        <SheetContent showOverlay={false}>
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>
              The list updates as you change them.
            </SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
      <p className="max-w-sm text-sm">
        12 invoices match. The page stays usable while the filters are open.
      </p>
    </div>
  )
}
