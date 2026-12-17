import { IconNote, IconSearch, IconWorld, IconX } from "@tabler/icons-react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
} from "@athene-x/ui/components/input-group"

// In maia, luma and rhea upstream's add-on text is under 4.5:1 on the
// group's tint, so the add-ons here hold icons, screen reader text or
// buttons with a variant of their own.

export function Sizes() {
  return (
    <div className="grid w-80 gap-3">
      <InputGroup>
        <InputGroupAddon>
          <IconSearch aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput aria-label="Search" defaultValue="Acme" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon" aria-label="Clear">
            <IconX aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup size="lg">
        <InputGroupAddon>
          <IconSearch aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput aria-label="Search, large" defaultValue="Acme" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-lg" aria-label="Clear, large">
            <IconX aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  )
}

export function ButtonSizes() {
  return (
    <div className="grid w-80 gap-3">
      <InputGroup>
        <InputGroupInput aria-label="Website" defaultValue="acme.example" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="default" variant="secondary">
            Visit
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup size="lg">
        <InputGroupInput
          aria-label="Website, large"
          defaultValue="acme.example"
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="lg" variant="secondary">
            Visit
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  )
}

export function LabelAddOn() {
  return (
    <div className="grid w-80 gap-3">
      <InputGroup>
        <InputGroupAddon htmlFor="input-group-site">
          <IconWorld aria-hidden="true" />
          <span className="sr-only">Site</span>
        </InputGroupAddon>
        <InputGroupInput id="input-group-site" defaultValue="acme" />
      </InputGroup>
      <InputGroup>
        <InputGroupAddon align="block-start" htmlFor="input-group-note">
          <IconNote aria-hidden="true" />
          <span className="sr-only">Note</span>
        </InputGroupAddon>
        <InputGroupTextarea id="input-group-note" />
        <InputGroupAddon align="block-end">
          <InputGroupButton size="sm" variant="default" className="ms-auto">
            Send
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  )
}
