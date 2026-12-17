import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldItem,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldText,
} from "@athene-x/ui/components/field"
import { Input } from "@athene-x/ui/components/input"
import { RadioGroup, RadioGroupItem } from "@athene-x/ui/components/radio-group"

// The controls of an invalid Field start empty: upstream's Field colours a
// value in it below 4.5:1 in maia, luma and rhea.

export function Validation() {
  // `match` shows the message while the field is invalid.
  return (
    <Field name="email" invalid className="w-72">
      <FieldLabel>Email</FieldLabel>
      <Input type="email" />
      <FieldDescription>Used to send account updates.</FieldDescription>
      <FieldError match>Enter a valid email address.</FieldError>
    </Field>
  )
}

export function ServerErrors() {
  return (
    <Field name="username" invalid className="w-72">
      <FieldLabel>Username</FieldLabel>
      <Input />
      <FieldError errors={[{ message: "Choose a username." }]} />
    </Field>
  )
}

export function Disabled() {
  return (
    <Field name="plan" disabled className="w-72">
      <FieldLabel>Plan</FieldLabel>
      <Input defaultValue="Team" />
      <FieldDescription>Only the owner can change the plan.</FieldDescription>
    </Field>
  )
}

export function RadioItems() {
  return (
    <Field name="priority" className="w-64">
      <FieldSet render={<RadioGroup defaultValue="low" />}>
        <FieldLegend variant="label">Priority</FieldLegend>
        <FieldItem>
          <RadioGroupItem value="low" />
          <FieldLabel>Low</FieldLabel>
        </FieldItem>
        <FieldItem>
          <RadioGroupItem value="high" />
          <FieldLabel>High</FieldLabel>
        </FieldItem>
      </FieldSet>
    </Field>
  )
}

export function SectionText() {
  return (
    <FieldGroup className="w-80">
      <FieldSet aria-describedby="field-owner-text">
        <FieldLegend>Owner</FieldLegend>
        <FieldText id="field-owner-text">
          The first member, who can manage the workspace.
        </FieldText>
        <Field name="ownerEmail">
          <FieldLabel>Owner email</FieldLabel>
          <Input type="email" defaultValue="owner@example.com" />
        </Field>
      </FieldSet>
    </FieldGroup>
  )
}
