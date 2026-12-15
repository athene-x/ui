import { Button } from "@athene-x/ui/components/button"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@athene-x/ui/components/popover"

// Each example opens its popover with `defaultOpen`, below its trigger, so
// the screenshot shows both.

// `showCloseButton`: an X in the popover's corner. `PopoverClose` closes it
// from a button of the caller's.
export function WithCloseButton() {
  return (
    <div className="h-48">
      <Popover defaultOpen>
        <PopoverTrigger render={<Button variant="outline" />}>
          What's new
        </PopoverTrigger>
        <PopoverContent showCloseButton>
          <PopoverHeader>
            <PopoverTitle>Saved views</PopoverTitle>
            <PopoverDescription>
              Keep a set of filters and open it again in one click.
            </PopoverDescription>
          </PopoverHeader>
          <PopoverClose
            className="self-start"
            render={<Button variant="outline" />}
          >
            Got it
          </PopoverClose>
        </PopoverContent>
      </Popover>
    </div>
  )
}

// `spacing="sm"`: padding one step under the style's.
export function Compact() {
  return (
    <div className="h-40">
      <Popover defaultOpen>
        <PopoverTrigger render={<Button variant="outline" />}>
          Shortcut
        </PopoverTrigger>
        <PopoverContent spacing="sm">
          <PopoverHeader>
            <PopoverTitle>Quick search</PopoverTitle>
            <PopoverDescription>Press / anywhere to search.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
    </div>
  )
}
