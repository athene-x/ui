import { waitFor } from "@testing-library/dom"
import { expect, test } from "vitest"
import { userEvent } from "vitest/browser"

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { Input } from "@athene-x/ui/components/input"

import { render } from "../internal/test"

// Field is a wrapper: its look shows in field.examples.tsx. This test keeps
// the behaviour our connected Field adds and no example can show: Base UI's
// validation, wired to upstream's markup. The other stories were cut with
// the owner's scope (recipe section I).

test("a connected Field validates on blur, shows and links the matching error, and clears it once valid", async () => {
  const { canvas } = await render(
    <div className="grid w-72 gap-4">
      <Field name="email" validationMode="onBlur">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" />
        <FieldDescription>Used to send account updates.</FieldDescription>
        <FieldError match="typeMismatch">
          Enter a valid email address.
        </FieldError>
      </Field>
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input />
      </Field>
    </div>
  )
  const email = canvas.getByRole("textbox", { name: "Email" })
  const field = email.closest<HTMLElement>("[data-slot=field]")!
  await userEvent.click(canvas.getByText("Email"))
  expect(email).toHaveFocus()
  expect(email).toHaveAccessibleDescription("Used to send account updates.")
  expect(field.querySelector("[data-slot=field-error]")).toBeNull()

  await userEvent.type(email, "invalid")
  await userEvent.tab()
  const error = await canvas.findByRole("alert")
  expect(error).toHaveTextContent("Enter a valid email address.")
  expect(email).toHaveAttribute("aria-invalid", "true")
  expect(email.getAttribute("aria-describedby")).toContain(error.id)
  // Upstream's rules read data-invalid="true", which Base UI does not write.
  expect(field).toHaveAttribute("data-invalid", "true")

  await userEvent.clear(email)
  await userEvent.type(email, "name@example.com")
  await userEvent.tab()
  await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
  expect(email).not.toHaveAttribute("aria-invalid", "true")
  expect(field).not.toHaveAttribute("data-invalid")
})
