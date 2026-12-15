import { waitFor } from "@testing-library/dom"
import { useRef, useState } from "react"
import { beforeEach, describe, expect, test } from "vitest"
import { userEvent } from "vitest/browser"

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

import { render, spyOnConsole } from "../internal/test"

// The main behaviour of the hook: a control Base UI does not wire reads its
// Field's label, description, error, invalid and disabled, from a plain Field
// with the caller's ids or from a connected one, and follows them as they
// change. Edge cases the stories had were cut with the owner's scope (recipe
// section I).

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

test("in a plain Field it reads the ids the caller gave and the invalid the caller set", async () => {
  const { canvas } = await render(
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
  )

  const named = canvas.getByTestId("Named probe")
  await waitFor(() => expect(named).toHaveAttribute("aria-invalid", "true"))
  expect(named).toHaveAttribute("aria-labelledby", "named-label")
  expect(named).toHaveAttribute("aria-describedby", "named-hint named-error")
  expect(named).toHaveAccessibleDescription("Shown under it. Wrong.")
  expect(named).toBeEnabled()

  // Without an id of the caller's there is nothing to point at.
  const anonymous = canvas.getByTestId("Anonymous probe")
  expect(anonymous).not.toHaveAttribute("aria-labelledby")
  expect(anonymous).not.toHaveAttribute("aria-describedby")
  expect(anonymous).not.toHaveAttribute("aria-invalid")
})

function Connected() {
  const [invalid, setInvalid] = useState(true)
  return (
    <form className="grid w-72 gap-4" noValidate>
      <Field name="x" invalid={invalid}>
        <FieldLabel>Connected</FieldLabel>
        <Probe name="Connected probe" />
        <FieldDescription>Hint text.</FieldDescription>
        <FieldError>Bad value.</FieldError>
      </Field>
      <Field name="off" disabled>
        <Probe name="Disabled probe" />
      </Field>
      <button type="button" onClick={() => setInvalid(false)}>
        Fix it
      </button>
    </form>
  )
}

describe("with the console watched", () => {
  beforeEach(spyOnConsole)

  test("in a connected Field it reads what Base UI set, and follows the error away", async () => {
    const { canvas } = await render(<Connected />)

    const probe = canvas.getByTestId("Connected probe")
    await waitFor(() => expect(probe).toHaveAttribute("aria-invalid", "true"))
    const label = canvas.getByText("Connected", { selector: "label" })
    expect(label.id).not.toBe("")
    expect(probe).toHaveAttribute("aria-labelledby", label.id)
    expect(probe).toHaveAccessibleName("Connected")
    await waitFor(() =>
      expect(probe).toHaveAccessibleDescription("Hint text. Bad value.")
    )
    await waitFor(() =>
      expect(canvas.getByTestId("Disabled probe")).toBeDisabled()
    )
    expect(probe).toBeEnabled()

    await userEvent.click(canvas.getByRole("button", { name: "Fix it" }))
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
    await waitFor(() => expect(probe).not.toHaveAttribute("aria-invalid"))
    await waitFor(() => expect(probe).toHaveAccessibleDescription("Hint text."))
    expect(console.error).not.toHaveBeenCalled()
    expect(console.warn).not.toHaveBeenCalled()
  })
})

function Toggled() {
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
}

test("it follows the invalid and disabled the caller sets on a plain Field", async () => {
  const { canvas } = await render(<Toggled />)

  const probe = canvas.getByTestId("Probe")
  expect(probe).not.toHaveAttribute("aria-invalid")
  expect(probe).toBeEnabled()
  await userEvent.click(canvas.getByRole("button", { name: "Toggle" }))
  await waitFor(() => expect(probe).toHaveAttribute("aria-invalid", "true"))
  await waitFor(() => expect(probe).toBeDisabled())
  await userEvent.click(canvas.getByRole("button", { name: "Toggle" }))
  await waitFor(() => expect(probe).not.toHaveAttribute("aria-invalid"))
  await waitFor(() => expect(probe).toBeEnabled())
})
