import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"

export function Sizes() {
  return (
    <div className="grid w-72 gap-4">
      <div className="grid gap-2">
        <Label htmlFor="input-default">Customer name</Label>
        <Input id="input-default" defaultValue="Acme" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="input-lg">Customer name, large</Label>
        <Input id="input-lg" controlSize="lg" defaultValue="Acme" />
      </div>
    </div>
  )
}
