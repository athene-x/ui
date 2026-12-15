import { Label } from "@athene-x/ui/components/label"
import { Textarea } from "@athene-x/ui/components/textarea"

export function Sizes() {
  return (
    <div className="grid w-72 gap-4">
      <div className="grid gap-2">
        <Label htmlFor="textarea-default">Handover note</Label>
        <Textarea id="textarea-default" defaultValue="Called on Monday." />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="textarea-lg">Handover note, large</Label>
        <Textarea id="textarea-lg" size="lg" defaultValue="Called on Monday." />
      </div>
    </div>
  )
}

export function FixedHeight() {
  return (
    <div className="grid w-72 gap-2">
      <Label htmlFor="textarea-fixed">Customer notes</Label>
      <Textarea
        id="textarea-fixed"
        autoGrow={false}
        rows={4}
        defaultValue="The height follows rows and the corner handle resizes it."
      />
    </div>
  )
}
