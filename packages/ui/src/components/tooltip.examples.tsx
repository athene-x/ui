import { Button } from "@athene-x/ui/components/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@athene-x/ui/components/tooltip"

// `spacing="sm"`: padding one step under the style's. Open with
// `defaultOpen`, above its trigger, so the screenshot shows both.
export function Compact() {
  return (
    <div className="pt-12">
      <Tooltip defaultOpen>
        <TooltipTrigger render={<Button variant="outline" />}>
          Archive
        </TooltipTrigger>
        <TooltipContent spacing="sm">Move to the archive</TooltipContent>
      </Tooltip>
    </div>
  )
}
