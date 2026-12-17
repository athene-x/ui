import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { TagInput } from "@athene-x/ui/components/tag-input"

// A plain Field has no ids of its own: `htmlFor` and `id` name the input.

export function Basic() {
  return (
    <Field className="w-80">
      <FieldLabel htmlFor="tags-basic">Labels</FieldLabel>
      <TagInput
        id="tags-basic"
        placeholder="Add a label"
        defaultValue={["design", "billing"]}
      />
    </Field>
  )
}

export function InField() {
  return (
    <Field className="w-80">
      <FieldLabel htmlFor="tags-recipients">Recipients</FieldLabel>
      <TagInput
        id="tags-recipients"
        aria-describedby="tags-recipients-hint"
        defaultValue={["preeya@company.com"]}
      />
      <FieldDescription id="tags-recipients-hint">
        Separate addresses with a comma.
      </FieldDescription>
    </Field>
  )
}

export function Limit() {
  return (
    <Field className="w-80">
      <FieldLabel htmlFor="tags-reviewers">Reviewers</FieldLabel>
      <TagInput
        id="tags-reviewers"
        aria-describedby="tags-reviewers-hint"
        max={2}
        defaultValue={["Preeya", "Somchai"]}
      />
      <FieldDescription id="tags-reviewers-hint">
        Two reviewers at most.
      </FieldDescription>
    </Field>
  )
}

export function Sizes() {
  return (
    <div className="grid w-80 gap-4">
      <Field>
        <FieldLabel htmlFor="tags-size-default">Default</FieldLabel>
        <TagInput id="tags-size-default" defaultValue={["design", "billing"]} />
      </Field>
      <Field>
        <FieldLabel htmlFor="tags-size-lg">Large</FieldLabel>
        <TagInput
          id="tags-size-lg"
          controlSize="lg"
          defaultValue={["design", "billing"]}
        />
      </Field>
    </div>
  )
}

export function Invalid() {
  return (
    <Field className="w-80" data-invalid="true">
      <FieldLabel htmlFor="tags-invalid">Recipients</FieldLabel>
      <TagInput
        id="tags-invalid"
        aria-invalid
        aria-describedby="tags-invalid-error"
        defaultValue={["preeya@company.com"]}
      />
      <FieldError id="tags-invalid-error">
        Add at least two recipients.
      </FieldError>
    </Field>
  )
}

export function Disabled() {
  return (
    <Field className="w-80">
      <FieldLabel htmlFor="tags-disabled">Labels</FieldLabel>
      <TagInput id="tags-disabled" disabled defaultValue={["design"]} />
    </Field>
  )
}
