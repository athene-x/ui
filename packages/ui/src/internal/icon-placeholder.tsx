import * as Tabler from "@tabler/icons-react"
import * as React from "react"

type IconPlaceholderProps = {
  lucide: string
  tabler: string
  hugeicons: string
  phosphor: string
  remixicon: string
} & React.ComponentProps<"svg">

// Dev-only stand-in for shadcn's icon placeholder: always renders Tabler.
// It never goes into the registry.
export function IconPlaceholder({
  lucide: _lucide,
  tabler,
  hugeicons: _hugeicons,
  phosphor: _phosphor,
  remixicon: _remixicon,
  ...props
}: IconPlaceholderProps) {
  const Icon = (
    Tabler as unknown as Record<
      string,
      React.ComponentType<React.ComponentProps<"svg">> | undefined
    >
  )[tabler]
  if (!Icon) {
    throw new Error(`IconPlaceholder: no Tabler icon named "${tabler}"`)
  }
  return <Icon {...props} />
}
