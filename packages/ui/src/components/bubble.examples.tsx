import { Bubble, BubbleContent } from "@athene-x/ui/components/bubble"

// `spacing="sm"` on BubbleContent: less padding, beside the default.
export function Compact() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Default</p>
        <Bubble variant="secondary">
          <BubbleContent>I finished the audit pass.</BubbleContent>
        </Bubble>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Compact</p>
        <Bubble variant="secondary">
          <BubbleContent spacing="sm">I finished the audit pass.</BubbleContent>
        </Bubble>
      </div>
    </div>
  )
}
