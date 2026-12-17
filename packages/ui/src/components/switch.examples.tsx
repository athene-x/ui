import { Label } from "@athene-x/ui/components/label"
import { Switch } from "@athene-x/ui/components/switch"

export function Sizes() {
  return (
    <div className="grid gap-3">
      {(["sm", "default", "lg"] as const).map((size) => (
        <div key={size} className="flex items-center gap-2">
          <Switch id={`switch-${size}`} size={size} defaultChecked />
          <Label htmlFor={`switch-${size}`}>
            {size === "sm" ? "Small" : size === "lg" ? "Large" : "Default"}
          </Label>
        </div>
      ))}
    </div>
  )
}
