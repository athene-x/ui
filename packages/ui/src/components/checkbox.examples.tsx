import { Checkbox } from "@athene-x/ui/components/checkbox"
import { Label } from "@athene-x/ui/components/label"

export function Sizes() {
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2">
        <Checkbox id="checkbox-default" defaultChecked />
        <Label htmlFor="checkbox-default">Send an invitation</Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id="checkbox-lg" size="lg" defaultChecked />
        <Label htmlFor="checkbox-lg">Send an invitation, large</Label>
      </div>
    </div>
  )
}

export function Indeterminate() {
  return (
    <div className="flex items-center gap-2">
      <Checkbox id="checkbox-mixed" indeterminate />
      <Label htmlFor="checkbox-mixed">Select all customers</Label>
    </div>
  )
}
