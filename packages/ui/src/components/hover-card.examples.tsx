import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@athene-x/ui/components/hover-card"

// `spacing="sm"`: padding one step under the style's. Open with
// `defaultOpen`, below its trigger, so the screenshot shows both.
export function Compact() {
  return (
    <div className="h-40">
      <HoverCard defaultOpen>
        <HoverCardTrigger href="#jane">@jane</HoverCardTrigger>
        <HoverCardContent spacing="sm">
          <p className="text-sm font-medium">Jane Cooper</p>
          <p className="text-sm">Support lead, Bangkok office.</p>
        </HoverCardContent>
      </HoverCard>
    </div>
  )
}
