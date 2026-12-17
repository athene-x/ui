import { Button } from "@athene-x/ui/components/button"
import { Spinner } from "@athene-x/ui/components/spinner"

// `size`: `sm`, the style's default and `lg`.
export function Sizes() {
  return (
    <div className="flex items-end gap-6">
      {(
        [
          ["sm", "Small"],
          [undefined, "Default"],
          ["lg", "Large"],
        ] as const
      ).map(([size, label]) => (
        <div key={label} className="flex flex-col items-center gap-2">
          <Spinner size={size} />
          <span className="text-sm text-muted-foreground">{label}</span>
        </div>
      ))}
    </div>
  )
}

// `decorative`: in a button that already says what is happening, the
// spinner is hidden from screen readers.
export function InButton() {
  return (
    <Button disabled>
      <Spinner decorative data-icon="inline-start" />
      Saving changes
    </Button>
  )
}
