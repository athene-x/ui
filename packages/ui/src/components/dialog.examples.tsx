import { Button } from "@athene-x/ui/components/button"
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@athene-x/ui/components/dialog"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"

// Each example opens its dialog with `defaultOpen`, one at a time, so the
// screenshot shows the dialog.

const terms = Array.from({ length: 12 }, (_, index) => (
  <p key={index}>
    {index + 1}. The service is provided as is, and features may change as the
    product grows.
  </p>
))

// `DialogBody` scrolls between a fixed header and footer, with a divider on
// the side that has more to read.
export function ScrollingBody() {
  return (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        Terms of service
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Terms of service</DialogTitle>
          <DialogDescription>Updated 1 November 2026.</DialogDescription>
        </DialogHeader>
        <DialogBody className="flex max-h-64 flex-col gap-3">
          {terms}
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Decline
          </DialogClose>
          <DialogClose render={<Button />}>Accept</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// `width="lg"`; `xl` is wider still.
export function Wide() {
  return (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        Edit address
      </DialogTrigger>
      <DialogContent width="lg">
        <DialogHeader>
          <DialogTitle>Edit address</DialogTitle>
          <DialogDescription>
            Where we send invoices and parcels.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div className="grid gap-2">
            <Label htmlFor="address-street">Street</Label>
            <Input id="address-street" defaultValue="12 Sukhumvit Road" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="address-city">City</Label>
            <Input id="address-city" defaultValue="Bangkok" />
          </div>
        </div>
        <DialogFooter showCloseButton>
          <Button>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// `spacing="sm"`: padding one step under the style's.
export function Compact() {
  return (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        Leave page
      </DialogTrigger>
      <DialogContent spacing="sm">
        <DialogHeader>
          <DialogTitle>Leave this page?</DialogTitle>
          <DialogDescription>
            Your changes have not been saved.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter showCloseButton>
          <Button>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
