import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent } from "storybook/test"

import { Checkbox } from "@athene-x/ui/components/checkbox"
import {
  Field,
  FieldError,
  FieldItem,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { Label } from "@athene-x/ui/components/label"

const meta = {
  title: "Components/Checkbox",
  component: Checkbox,
} satisfies Meta<typeof Checkbox>

export default meta
type Story = StoryObj<typeof meta>

export const FormControl: Story = {
  render: () => (
    <form
      aria-label="Invitation settings"
      className="flex min-h-9 items-center gap-2"
    >
      <Checkbox id="newsletter" name="newsletter" value="yes" />
      <Label htmlFor="newsletter">Send an invitation</Label>
    </form>
  ),
  play: async ({ canvas }) => {
    const checkbox = canvas.getByRole("checkbox", {
      name: "Send an invitation",
    })
    const form = canvas.getByRole<HTMLFormElement>("form", {
      name: "Invitation settings",
    })
    await expect(new FormData(form).has("newsletter")).toBe(false)
    await userEvent.tab()
    await expect(checkbox).toHaveFocus()
    await expect(getComputedStyle(checkbox).boxShadow).not.toBe("none")
    await userEvent.keyboard(" ")
    await expect(checkbox).toBeChecked()
    await expect(new FormData(form).get("newsletter")).toBe("yes")
    await userEvent.click(canvas.getByText("Send an invitation"))
    await expect(checkbox).not.toBeChecked()
  },
}

export const Mixed: Story = {
  render: function MixedExample() {
    const [state, setState] = useState<boolean | "mixed">("mixed")
    return (
      <Checkbox
        aria-label="Select all customers"
        indeterminate={state === "mixed"}
        checked={state === true}
        onCheckedChange={setState}
      />
    )
  },
  play: async ({ canvas }) => {
    const checkbox = canvas.getByRole("checkbox")
    await expect(checkbox).toBePartiallyChecked()
    const icons = checkbox.querySelectorAll("svg")
    await expect(getComputedStyle(icons[0]!).display).toBe("none")
    await expect(getComputedStyle(icons[1]!).display).toBe("block")
    await userEvent.click(checkbox)
    await expect(checkbox).toBeChecked()
    await expect(checkbox).not.toBePartiallyChecked()
  },
}

export const DisabledAndReadOnly: Story = {
  render: () => (
    <div className="flex gap-4">
      <Checkbox disabled defaultChecked aria-label="Permission unavailable" />
      <Checkbox readOnly defaultChecked aria-label="Permission required" />
    </div>
  ),
  play: async ({ canvas }) => {
    const disabled = canvas.getByRole("checkbox", {
      name: "Permission unavailable",
    })
    const readOnly = canvas.getByRole("checkbox", {
      name: "Permission required",
    })
    await expect(disabled).toHaveAttribute("aria-disabled", "true")
    await userEvent.tab()
    await expect(readOnly).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(readOnly).toBeChecked()
    await expect(getComputedStyle(disabled).cursor).toBe("not-allowed")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme, index) => (
        <div
          key={theme}
          data-theme={theme}
          className="flex items-center gap-3 bg-background p-2"
        >
          <Checkbox
            id={theme}
            size={(["sm", "default", "lg"] as const)[index]}
            defaultChecked
          />
          <Label htmlFor={theme}>เปิดใช้งาน</Label>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const boxes = canvas.getAllByRole("checkbox", { name: "เปิดใช้งาน" })
    await expect(boxes.map((box) => box.getBoundingClientRect().width)).toEqual(
      [16, 20, 24]
    )
    await expect(
      boxes.map((box) => getComputedStyle(box).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
  },
}

const onCheckedChange = fn()

export const Callbacks: Story = {
  beforeEach: () => onCheckedChange.mockClear(),
  render: () => (
    <div className="flex gap-4">
      <Checkbox
        defaultChecked
        aria-label="Email updates"
        onCheckedChange={(checked) => onCheckedChange(checked)}
      />
      <Checkbox
        disabled
        aria-label="SMS updates"
        onCheckedChange={(checked) => onCheckedChange(checked)}
      />
      <Checkbox
        readOnly
        aria-label="Security alerts"
        onCheckedChange={(checked) => onCheckedChange(checked)}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const email = canvas.getByRole("checkbox", { name: "Email updates" })
    const sms = canvas.getByRole("checkbox", { name: "SMS updates" })
    const alerts = canvas.getByRole("checkbox", { name: "Security alerts" })
    await expect(email).toHaveAttribute("data-slot", "checkbox")
    await expect(email).toHaveAttribute("data-size", "default")

    await userEvent.click(email)
    await expect(email).not.toBeChecked()
    await userEvent.keyboard(" ")
    await expect(email).toBeChecked()
    await expect(onCheckedChange.mock.calls).toEqual([[false], [true]])

    // Disabled and read-only checkboxes don't change or report a change.
    await userEvent.click(sms, { pointerEventsCheck: 0 })
    await expect(sms).not.toBeChecked()
    await userEvent.tab()
    await expect(alerts).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(alerts).not.toBeChecked()
    await expect(onCheckedChange).toHaveBeenCalledTimes(2)
  },
}

export const Invalid: Story = {
  render: function Example() {
    const [accepted, setAccepted] = useState(false)
    return (
      <Field invalid={!accepted} className="w-64">
        <FieldItem>
          <Checkbox required checked={accepted} onCheckedChange={setAccepted} />
          <FieldLabel>Accept the terms</FieldLabel>
        </FieldItem>
        <FieldError
          errors={accepted ? [] : [{ message: "Accept the terms to go on." }]}
        />
      </Field>
    )
  },
  play: async ({ canvas }) => {
    const checkbox = canvas.getByRole("checkbox", { name: "Accept the terms" })
    await expect(checkbox).toHaveAttribute("aria-invalid", "true")
    await expect(checkbox).toHaveAttribute("aria-required", "true")
    await expect(checkbox).toHaveAccessibleDescription(
      "Accept the terms to go on."
    )
    const invalidBorder = getComputedStyle(checkbox).borderTopColor

    await userEvent.click(canvas.getByText("Accept the terms"))
    await expect(checkbox).toBeChecked()
    await expect(checkbox).not.toHaveAttribute("aria-invalid")
    await expect(canvas.queryByRole("alert")).toBeNull()
    await expect(getComputedStyle(checkbox).borderTopColor).not.toBe(
      invalidBorder
    )
  },
}
