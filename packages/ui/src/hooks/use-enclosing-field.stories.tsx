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

import { spyOnConsole, wait } from "../internal/story"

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

/** Counts the different objects the hook has returned for its control. */
function Identity() {
  const ref = useRef<HTMLInputElement>(null)
  const field = useEnclosingField(ref)
  const seen = useRef(new Set<EnclosingField>())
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
      <Field data-invalid="true" data-disabled="true">
        <FieldLabel id="inner-label">Inner</FieldLabel>
        <Probe name="Inner probe" />
        <FieldDescription id="inner-hint">Inner hint.</FieldDescription>
      </Field>
      <Probe name="Outer probe" />
      <FieldDescription id="outer-hint">Outer hint.</FieldDescription>
    </Field>
  ),
  play: async ({ canvas }) => {
    const outer = canvas.getByTestId("Outer probe")
    const inner = canvas.getByTestId("Inner probe")
    await waitFor(() => expect(inner).toBeDisabled())
    await expect(inner).toHaveAttribute("aria-labelledby", "inner-label")
    await expect(inner).toHaveAttribute("aria-describedby", "inner-hint")
    await expect(inner).toHaveAttribute("aria-invalid", "true")
    // The outer Field has no label of its own, and the inner one comes first
    // in the document: its label, description, invalid and disabled stay inside.
    await expect(outer).not.toHaveAttribute("aria-labelledby")
    await expect(outer).toHaveAttribute("aria-describedby", "outer-hint")
    await expect(outer).not.toHaveAttribute("aria-invalid")
    await expect(outer).toBeEnabled()
  },
}

export const IdlessFirstLabel: Story = {
  render: () => (
    <Field>
      <FieldLabel>Without an id</FieldLabel>
      <FieldLabel id="second-label">With an id</FieldLabel>
      <Probe name="Probe" />
    </Field>
  ),
  play: async ({ canvas }) => {
    // The first label that has an id, not the first label.
    await waitFor(() =>
      expect(canvas.getByTestId("Probe")).toHaveAttribute(
        "aria-labelledby",
        "second-label"
      )
    )
  },
}

export const FollowsCaller: Story = {
  render: function Render() {
    const [on, setOn] = useState(false)
    return (
      <div className="grid w-72 gap-4">
        <Field
          data-invalid={on ? "true" : undefined}
          data-disabled={on ? "true" : undefined}
        >
          <Probe name="Probe" />
        </Field>
        <button type="button" onClick={() => setOn(!on)}>
          Toggle
        </button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const probe = canvas.getByTestId("Probe")
    await expect(probe).not.toHaveAttribute("aria-invalid")
    await expect(probe).toBeEnabled()
    await userEvent.click(canvas.getByRole("button", { name: "Toggle" }))
    await waitFor(() => expect(probe).toHaveAttribute("aria-invalid", "true"))
    await waitFor(() => expect(probe).toBeDisabled())
    await userEvent.click(canvas.getByRole("button", { name: "Toggle" }))
    await waitFor(() => expect(probe).not.toHaveAttribute("aria-invalid"))
    await waitFor(() => expect(probe).toBeEnabled())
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
  render: () => <Probe name="Alone" />,
  play: async ({ canvas }) => {
    const alone = canvas.getByTestId("Alone")
    await expect(alone).not.toHaveAttribute("aria-labelledby")
    await expect(alone).not.toHaveAttribute("aria-describedby")
    await expect(alone).not.toHaveAttribute("aria-invalid")
    await expect(alone).toBeEnabled()
  },
}

export const UnchangedKeepsObject: Story = {
  render: function Render() {
    const [extra, setExtra] = useState(0)
    return (
      <div className="grid w-72 gap-4">
        <Field>
          <FieldLabel id="same-label">Same</FieldLabel>
          <Identity />
          {Array.from({ length: extra }, (_, index) => (
            <span key={index} data-testid="extra" />
          ))}
        </Field>
        <button type="button" onClick={() => setExtra(extra + 1)}>
          Add
        </button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const identity = canvas.getByRole("textbox", { name: "Identity" })
    // The empty answer, then the one read from the Field.
    await waitFor(() => expect(identity).toHaveAttribute("data-distinct", "2"))
    await userEvent.click(canvas.getByRole("button", { name: "Add" }))
    await userEvent.click(canvas.getByRole("button", { name: "Add" }))
    await expect(canvas.getAllByTestId("extra")).toHaveLength(2)
    // The Field changed under the hook, but not what it reads.
    await wait(100)
    await expect(identity).toHaveAttribute("data-distinct", "2")
  },
}
