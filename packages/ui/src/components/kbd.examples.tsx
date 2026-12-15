import { Kbd, KbdGroup } from "@athene-x/ui/components/kbd"

// `size="lg"`: a larger key cap, beside the style's default.
export function Sizes() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="w-16 text-sm text-muted-foreground">Default</span>
        <KbdGroup>
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </div>
      <div className="flex items-center gap-3">
        <span className="w-16 text-sm text-muted-foreground">Large</span>
        <KbdGroup>
          <Kbd size="lg">Ctrl</Kbd>
          <Kbd size="lg">K</Kbd>
        </KbdGroup>
      </div>
    </div>
  )
}
