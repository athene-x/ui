import { Fragment } from "react"

import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { TagInput } from "@athene-x/ui/components/tag-input"

const controlSizes = ["default", "lg"] as const

const longTags = [
  "ลูกค้าองค์กรขนาดใหญ่ที่มีสัญญาบริการรายปี",
  "REF-000000000000000000000000000000001",
  "VIP",
]

export function Basic() {
  return (
    <div className="w-80">
      <TagInput
        aria-label="Labels"
        placeholder="Add a label"
        defaultValue={["design", "billing"]}
      />
    </div>
  )
}

export function InField() {
  return (
    <div className="w-80">
      <Field>
        <FieldLabel htmlFor="example-recipients">Recipients</FieldLabel>
        <TagInput
          id="example-recipients"
          defaultValue={["preeya@company.com"]}
        />
        <FieldDescription>Separate addresses with a comma.</FieldDescription>
      </Field>
    </div>
  )
}

export function Limit() {
  return (
    <div className="w-80">
      <TagInput
        aria-label="Reviewers"
        max={2}
        defaultValue={["Preeya", "Somchai"]}
      />
    </div>
  )
}

export function Matrix() {
  return (
    <div className="grid w-80 gap-2">
      {controlSizes.map((controlSize) => (
        <Fragment key={controlSize}>
          <TagInput
            controlSize={controlSize}
            aria-label={`${controlSize} empty`}
            placeholder="Add a label"
          />
          <TagInput
            controlSize={controlSize}
            aria-label={`${controlSize} filled`}
            defaultValue={["design", "billing", "urgent"]}
          />
          <TagInput
            controlSize={controlSize}
            aria-label={`${controlSize} invalid`}
            aria-invalid
            defaultValue={["design"]}
          />
          {/* No tags: a disabled field dims them to 50%, under 4.5:1 for axe,
              which exempts only a disabled control. */}
          <TagInput
            controlSize={controlSize}
            aria-label={`${controlSize} disabled`}
            disabled
          />
          <TagInput
            controlSize={controlSize}
            aria-label={`${controlSize} read only`}
            readOnly
            defaultValue={["design"]}
          />
          <TagInput
            controlSize={controlSize}
            aria-label={`${controlSize} long`}
            defaultValue={longTags}
          />
        </Fragment>
      ))}
    </div>
  )
}
