import { IconArrowRight, IconDeviceFloppy } from "@tabler/icons-react"

import { Button } from "@athene-x/ui/components/button"

export function Colors() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="brand">Brand</Button>
      <Button variant="success">Success</Button>
      <Button variant="warning">Warning</Button>
    </div>
  )
}

export function WithIcons() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button startIcon={<IconDeviceFloppy />}>Save changes</Button>
      <Button variant="outline" endIcon={<IconArrowRight />}>
        Continue
      </Button>
    </div>
  )
}

export function Loading() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button loading loadingLabel="Saving">
        Save changes
      </Button>
      <Button variant="outline" loading startIcon={<IconDeviceFloppy />}>
        Save draft
      </Button>
      <Button size="icon" loading aria-label="Save">
        <IconDeviceFloppy />
      </Button>
    </div>
  )
}

export function AsLink() {
  return (
    <Button
      variant="outline"
      // Button supplies the link text as children.
      // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/control-has-associated-label
      render={<a href="#dashboard" />}
      endIcon={<IconArrowRight />}
    >
      Go to dashboard
    </Button>
  )
}
