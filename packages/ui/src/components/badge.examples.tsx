import { IconCircleCheck } from "@tabler/icons-react"

import { Badge } from "@athene-x/ui/components/badge"

export function Appearances() {
  return (
    <div className="flex flex-wrap gap-2">
      <Badge variant="brand" appearance="soft">
        Soft
      </Badge>
      <Badge variant="brand" appearance="solid">
        Solid
      </Badge>
      <Badge variant="brand" appearance="outline">
        Outline
      </Badge>
    </div>
  )
}

export function Colors() {
  return (
    <div className="flex flex-wrap gap-2">
      <Badge variant="brand" appearance="soft">
        New
      </Badge>
      <Badge variant="success" appearance="soft">
        Paid
      </Badge>
      <Badge variant="warning" appearance="soft">
        Pending
      </Badge>
      <Badge variant="destructive" appearance="soft">
        Overdue
      </Badge>
    </div>
  )
}

export function WithIcon() {
  return (
    <div className="flex flex-wrap gap-2">
      <Badge variant="success" appearance="solid">
        <IconCircleCheck data-icon="inline-start" aria-hidden="true" />
        Verified
      </Badge>
      <Badge variant="success" appearance="outline">
        <IconCircleCheck data-icon="inline-start" aria-hidden="true" />
        Verified
      </Badge>
    </div>
  )
}

export function Small() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="brand" appearance="soft" size="sm">
        Beta
      </Badge>
      <Badge variant="warning" appearance="solid" size="sm">
        3 left
      </Badge>
    </div>
  )
}
