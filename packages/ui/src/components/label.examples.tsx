import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"

export function Disabled() {
  return (
    <div className="grid max-w-xs gap-2">
      <Label disabled htmlFor="label-archived">
        Archived workspace
      </Label>
      <Input id="label-archived" disabled defaultValue="Acme" />
    </div>
  )
}

export function WrappingAControl() {
  return (
    <Label render={<label className="grid max-w-xs gap-2" />}>
      <span>Billing email</span>
      <Input type="email" defaultValue="billing@example.com" />
    </Label>
  )
}
