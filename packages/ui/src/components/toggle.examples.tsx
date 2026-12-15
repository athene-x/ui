import {
  IconAlignCenter,
  IconAlignLeft,
  IconAlignRight,
  IconBold,
} from "@tabler/icons-react"

import { Toggle } from "@athene-x/ui/components/toggle"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@athene-x/ui/components/toggle-group"

export function IconSizes() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle size="icon-sm" aria-label="Bold, small">
        <IconBold aria-hidden="true" />
      </Toggle>
      <Toggle size="icon" aria-label="Bold" defaultPressed>
        <IconBold aria-hidden="true" />
      </Toggle>
      <Toggle size="icon-lg" aria-label="Bold, large">
        <IconBold aria-hidden="true" />
      </Toggle>
    </div>
  )
}

export function IconsInAGroup() {
  return (
    <ToggleGroup
      aria-label="Text alignment"
      spacing={0}
      variant="outline"
      size="icon"
      defaultValue={["left"]}
    >
      <ToggleGroupItem value="left" aria-label="Align left">
        <IconAlignLeft aria-hidden="true" />
      </ToggleGroupItem>
      <ToggleGroupItem value="center" aria-label="Align center">
        <IconAlignCenter aria-hidden="true" />
      </ToggleGroupItem>
      <ToggleGroupItem value="right" aria-label="Align right">
        <IconAlignRight aria-hidden="true" />
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
