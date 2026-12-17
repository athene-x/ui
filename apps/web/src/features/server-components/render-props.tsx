import { Checkbox } from "@athene-x/ui/components/checkbox"
import { Direction } from "@athene-x/ui/components/direction"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@athene-x/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@athene-x/ui/components/input-group"
import { Label } from "@athene-x/ui/components/label"

// Each client part below gets a `render` element made here, in a server
// component, with a tag that differs from the part's default. SidebarInset
// gets one in the (demo) layout.
//
// In `next dev`, the elements a server component returns after awaiting a
// later task (as one that fetches data does) reach a client part as lazy
// references, which the part must read as the element (B3). Without the
// await below they arrive as plain elements and nothing here would show it.

/** Client parts given a `render` element by a server component. */
export async function RenderProps() {
  await new Promise((resolve) => setTimeout(resolve, 0))
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-2">
        <Label id="rp-plan-label" render={<span />}>
          Plan
        </Label>
        <InputGroup render={<span />}>
          <InputGroupAddon render={<span />}>#</InputGroupAddon>
          <InputGroupInput
            aria-labelledby="rp-plan-label"
            defaultValue="Team"
          />
        </InputGroup>
      </div>

      <Field orientation="horizontal">
        <Checkbox id="rp-terms" name="terms" />
        <FieldContent render={<section />}>
          <FieldLabel htmlFor="rp-terms">Accept the terms</FieldLabel>
          <FieldDescription>You can read them at any time.</FieldDescription>
        </FieldContent>
      </Field>

      <FieldSet render={<fieldset />}>
        <FieldLegend>Billing address</FieldLegend>
        <Field>
          <FieldLabel htmlFor="rp-city">City</FieldLabel>
          <InputGroup>
            <InputGroupInput id="rp-city" name="city" defaultValue="Bangkok" />
          </InputGroup>
        </Field>
      </FieldSet>

      <Direction direction="rtl" render={<section />} lang="ar">
        <p className="text-sm">مرحبا بالعالم</p>
      </Direction>
    </div>
  )
}
