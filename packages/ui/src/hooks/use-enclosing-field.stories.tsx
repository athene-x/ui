import type { Meta, StoryObj } from "@storybook/react-vite"
import { useEffect, useRef, useState } from "react"
import { expect, userEvent, waitFor } from "storybook/test"

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import {
  useEnclosingField,
  type EnclosingField,
} from "@athene-x/ui/hooks/use-enclosing-field"

import { spyOnConsole } from "../internal/story"

const meta = { title: "Hooks/useEnclosingField" } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

/** A control Base UI does not wire, which takes everything from the hook. */
function Probe({ name }: { name: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const field: EnclosingField = useEnclosingField(ref)
  return (
    <input
      ref={ref}
      data-testid={name}
      aria-label={field.labelId ? undefined : name}
      aria-labelledby={field.labelId}
      aria-describedby={field.describedBy}
      aria-invalid={field.invalid || undefined}
      disabled={field.disabled}
    />
  )
}

/** The hook's result for a control, as the same object across renders. */
function Identity() {
  const ref = useRef<HTMLInputElement>(null)
  const field = useEnclosingField(ref)
  const seen = useRef(new Set<EnclosingField>())
  // A second and third render must not give the hook a reason to answer anew.
  const [renders, render] = useState(0)
  useEffect(() => {
    if (renders < 2) render(renders + 1)
  }, [renders])
  useEffect(() => {
    seen.current.add(field)
    ref.current!.dataset.distinct = String(seen.current.size)
  })
  return <input ref={ref} aria-label="Identity" />
}

export const PlainFieldWithIds: Story = {
  render: () => (
    <div className="grid w-72 gap-6">
      <Field data-invalid="true">
        <FieldLabel id="named-label" htmlFor="named">
          Named
        </FieldLabel>
        <Probe name="Named probe" />
        <FieldDescription id="named-hint">Shown under it.</FieldDescription>
        <FieldError id="named-error">Wrong.</FieldError>
      </Field>
      <Field>
        <FieldLabel>Anonymous</FieldLabel>
        <Probe name="Anonymous probe" />
        <FieldDescription>No id, so no description.</FieldDescription>
      </Field>
    </div>
  ),
  play: async ({ canvas }) => {
    const named = canvas.getByTestId("Named probe")
    await waitFor(() => expect(named).toHaveAttribute("aria-invalid", "true"))
    await expect(named).toHaveAttribute("aria-labelledby", "named-label")
    await expect(named).toHaveAttribute(
      "aria-describedby",
      "named-hint named-error"
    )
    await expect(named).toHaveAccessibleDescription("Shown under it. Wrong.")
    await expect(named).toBeEnabled()

    // Without an id of the caller's there is nothing to point at.
    const anonymous = canvas.getByTestId("Anonymous probe")
    await expect(anonymous).not.toHaveAttribute("aria-labelledby")
    await expect(anonymous).not.toHaveAttribute("aria-describedby")
    await expect(anonymous).not.toHaveAttribute("aria-invalid")
  },
}

export const ConnectedField: Story = {
  beforeEach: spyOnConsole,
  render: function Render() {
    const [invalid, setInvalid] = useState(true)
    return (
      <form className="grid w-72 gap-4" noValidate>
        <Field name="x" invalid={invalid}>
          <FieldLabel>Connected</FieldLabel>
          <Probe name="Connected probe" />
          <FieldDescription>Hint text.</FieldDescription>
          <FieldError>Bad value.</FieldError>
        </Field>
        <button type="button" onClick={() => setInvalid(false)}>
          Fix it
        </button>
      </form>
    )
  },
  play: async ({ canvas }) => {
    const probe = canvas.getByTestId("Connected probe")
    await waitFor(() => expect(probe).toHaveAttribute("aria-invalid", "true"))
    const label = canvas.getByText("Connected", { selector: "label" })
    await expect(label.id).not.toBe("")
    await expect(probe).toHaveAttribute("aria-labelledby", label.id)
    await expect(probe).toHaveAccessibleName("Connected")
    await waitFor(() =>
      expect(probe).toHaveAccessibleDescription("Hint text. Bad value.")
    )

    await userEvent.click(canvas.getByRole("button", { name: "Fix it" }))
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
    await waitFor(() => expect(probe).not.toHaveAttribute("aria-invalid"))
    await waitFor(() => expect(probe).toHaveAccessibleDescription("Hint text."))
  },
}

export const NestedField: Story = {
  render: () => (
    <Field>
      <FieldLabel id="outer-label">Outer</FieldLabel>
      <Probe name="Outer probe" />
      <FieldDescription id="outer-hint">Outer hint.</FieldDescription>
      <Field data-invalid="true" data-disabled="true">
        <FieldLabel id="inner-label">Inner</FieldLabel>
        <Probe name="Inner probe" />
        <FieldDescription id="inner-hint">Inner hint.</FieldDescription>
      </Field>
    </Field>
  ),
  play: async ({ canvas }) => {
    const outer = canvas.getByTestId("Outer probe")
    const inner = canvas.getByTestId("Inner probe")
    await waitFor(() => expect(inner).toBeDisabled())
    await expect(inner).toHaveAttribute("aria-labelledby", "inner-label")
    await expect(inner).toHaveAttribute("aria-describedby", "inner-hint")
    await expect(inner).toHaveAttribute("aria-invalid", "true")
    // The inner Field's label, description, invalid and disabled stay inside.
    await expect(outer).toHaveAttribute("aria-labelledby", "outer-label")
    await expect(outer).toHaveAttribute("aria-describedby", "outer-hint")
    await expect(outer).not.toHaveAttribute("aria-invalid")
    await expect(outer).toBeEnabled()
  },
}

export const DisabledField: Story = {
  beforeEach: spyOnConsole,
  render: () => (
    <div className="grid w-72 gap-4">
      <Field name="off" disabled>
        <Probe name="Connected probe" />
      </Field>
      <Field data-disabled="true">
        <Probe name="Plain probe" />
      </Field>
      <Field data-disabled="false" data-invalid="false">
        <FieldLabel>False values</FieldLabel>
        <Probe name="False probe" />
      </Field>
    </div>
  ),
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByTestId("Connected probe")).toBeDisabled()
    )
    await expect(canvas.getByTestId("Plain probe")).toBeDisabled()
    // "false" is not set.
    const falsy = canvas.getByTestId("False probe")
    await expect(falsy).toBeEnabled()
    await expect(falsy).not.toHaveAttribute("aria-invalid")
  },
}

export const OutsideField: Story = {
  render: () => (
    <div>
      <Probe name="Alone" />
      <Identity />
    </div>
  ),
  play: async ({ canvas }) => {
    const alone = canvas.getByTestId("Alone")
    await expect(alone).not.toHaveAttribute("aria-labelledby")
    await expect(alone).not.toHaveAttribute("aria-describedby")
    await expect(alone).not.toHaveAttribute("aria-invalid")
    await expect(alone).toBeEnabled()
    // Nothing changes, so the hook keeps returning the object it started with.
    await expect(
      canvas.getByRole("textbox", { name: "Identity" })
    ).toHaveAttribute("data-distinct", "1")
  },
}
