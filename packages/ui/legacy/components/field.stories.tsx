import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Checkbox } from "@athene-x/ui/components/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldItem,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldText,
  FieldTitle,
} from "@athene-x/ui/components/field"
import { Input } from "@athene-x/ui/components/input"
import { RadioGroup, RadioGroupItem } from "@athene-x/ui/components/radio-group"

const meta = {
  title: "Components/Field",
  component: Field,
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

export const Validation: Story = {
  render: () => (
    <FieldGroup className="w-72">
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
    </FieldGroup>
  ),
  play: async ({ canvas }) => {
    const email = canvas.getByRole("textbox", { name: "Email" })
    await userEvent.click(canvas.getByText("Email"))
    await expect(email).toHaveFocus()
    await expect(email).toHaveAccessibleDescription(
      "Used to send account updates."
    )
    await expect(getComputedStyle(email).height).toBe("36px")
    await userEvent.type(email, "invalid")
    await userEvent.tab()
    await expect(canvas.getByRole("textbox", { name: "Name" })).toHaveFocus()
    const error = await canvas.findByRole("alert")
    await expect(email).toHaveAttribute("aria-invalid", "true")
    await expect(email).toHaveAccessibleDescription(
      /Enter a valid email address/
    )
    await userEvent.clear(email)
    await userEvent.type(email, "name@example.com")
    await userEvent.tab()
    await waitFor(() => expect(error).not.toBeInTheDocument())
    await expect(email).not.toHaveAttribute("aria-invalid", "true")
  },
}

export const ExternalErrors: Story = {
  render: () => (
    <form aria-label="Profile">
      <Field name="username" invalid>
        <FieldLabel>Username</FieldLabel>
        <Input defaultValue="Taken" />
        <FieldError
          errors={[
            { message: "Already taken" },
            { message: "Already taken" },
            undefined,
            { message: "Use lowercase letters" },
          ]}
        />
      </Field>
      <Field name="displayName">
        <FieldLabel>Display name</FieldLabel>
        <Input defaultValue="Ada" />
        <FieldError errors={[{}, undefined, { message: " " }]} />
      </Field>
    </form>
  ),
  play: async ({ canvas }) => {
    const username = canvas.getByRole("textbox", { name: "Username" })
    const alert = canvas.getByRole("alert")
    await expect(within(alert).getAllByRole("listitem")).toHaveLength(2)
    await expect(username).toHaveAccessibleDescription(
      /Already taken.*Use lowercase letters/
    )
    await expect(getComputedStyle(alert).fontSize).toBe("14px")
    const form = canvas.getByRole<HTMLFormElement>("form")
    await expect(new FormData(form).get("username")).toBe("Taken")
    await expect(canvas.getAllByRole("alert")).toHaveLength(1)
  },
}

export const Responsive: Story = {
  render: function Example() {
    const [wide, setWide] = useState(false)
    return (
      <div className="grid gap-3">
        <Button
          variant="outline"
          className="justify-self-start"
          onClick={() => setWide((value) => !value)}
        >
          Toggle width
        </Button>
        <FieldGroup className={wide ? "w-[32rem]" : "w-40"}>
          <Field orientation="responsive">
            <Checkbox />
            <FieldContent render={<section />}>
              <FieldLabel>ส่งคำเชิญ</FieldLabel>
              <FieldDescription>
                CustomerNotificationPreferencesWithoutSpaces
              </FieldDescription>
            </FieldContent>
          </Field>
        </FieldGroup>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const box = canvas.getByRole("checkbox", { name: "ส่งคำเชิญ" })
    const field = box.closest<HTMLElement>('[data-slot="field"]')!
    await expect(getComputedStyle(field).flexDirection).toBe("column")
    await expect(field.scrollWidth).toBe(field.clientWidth)
    await userEvent.click(canvas.getByRole("button", { name: "Toggle width" }))
    await expect(getComputedStyle(field).flexDirection).toBe("row")
    await userEvent.click(canvas.getByText("ส่งคำเชิญ"))
    await expect(box).toBeChecked()
  },
}

export const ErrorMessages: Story = {
  render: () => (
    <FieldGroup className="w-72">
      <Field name="code" invalid>
        <FieldLabel>Code</FieldLabel>
        <Input />
        <FieldError errors={[{ message: " Required " }]} />
      </Field>
      <Field name="alias" invalid>
        <FieldLabel>Alias</FieldLabel>
        <Input />
        <FieldError errors={[{ message: "From the server" }]}>
          Shown instead
        </FieldError>
      </Field>
      <Field name="note">
        <FieldLabel>Note</FieldLabel>
        <Input />
        <FieldError errors={[]} />
      </Field>
    </FieldGroup>
  ),
  play: async ({ canvas }) => {
    const [single, custom, ...rest] = canvas.getAllByRole("alert")
    await expect(rest).toHaveLength(0)
    // One message is plain text, trimmed, not a one-item list.
    await expect(single!.textContent).toBe("Required")
    await expect(within(single!).queryByRole("list")).toBeNull()
    await expect(single).toHaveAttribute("data-slot", "field-error")
    const code = canvas.getByRole("textbox", { name: "Code" })
    await expect(code).toHaveAttribute("aria-invalid", "true")
    await expect(code).toHaveAccessibleDescription("Required")
    await expect(custom!.textContent).toBe("Shown instead")
    const note = canvas.getByRole("textbox", { name: "Note" })
    await expect(note).not.toHaveAttribute("aria-invalid")
    await expect(note).not.toHaveAttribute("aria-describedby")
  },
}

export const DisabledFieldSet: Story = {
  render: () => (
    <FieldSet disabled className="w-72">
      <FieldLegend>Billing</FieldLegend>
      <Field>
        <FieldLabel nativeLabel={false}>Plan</FieldLabel>
        <Input defaultValue="Team" />
      </Field>
      <FieldSeparator />
      <Field orientation="horizontal">
        <Checkbox />
        <FieldContent render={<section className="italic" />}>
          <FieldLabel>Send invoices</FieldLabel>
        </FieldContent>
      </Field>
    </FieldSet>
  ),
  play: async ({ canvas, canvasElement }) => {
    const group = canvas.getByRole("group", { name: "Billing" })
    await expect(group).toBeDisabled()
    await expect(group).toHaveAttribute("data-disabled")
    await expect(canvas.getByText("Billing")).toHaveAttribute(
      "data-variant",
      "legend"
    )
    const plan = canvas.getByRole("textbox", { name: "Plan" })
    await expect(plan).toBeDisabled()
    await expect(canvas.getByText("Plan").tagName).toBe("SPAN")
    await expect(canvas.getByText("Plan")).toHaveAttribute(
      "data-slot",
      "field-label"
    )
    const checkbox = canvas.getByRole("checkbox", { name: "Send invoices" })
    await expect(checkbox).toHaveAttribute("aria-disabled", "true")
    await userEvent.click(canvas.getByText("Send invoices"))
    await expect(checkbox).not.toBeChecked()
    await userEvent.tab()
    await expect(document.body).toHaveFocus()
    const separator = canvasElement.querySelector(
      "[data-slot=field-separator]"
    )!
    // Without text there is one line and no label box.
    await expect(separator.childElementCount).toBe(1)
    const content = canvasElement.querySelector("[data-slot=field-content]")!
    await expect(content.tagName).toBe("SECTION")
    await expect(getComputedStyle(content).fontStyle).toBe("italic")
    await expect(getComputedStyle(content).flexDirection).toBe("column")
  },
}

function documentTheme(theme: "bold" | "soft" | "editorial") {
  return () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = theme
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  }
}

export const RadioGroupItems: Story = {
  render: () => (
    <Field invalid className="w-64">
      <FieldSet render={<RadioGroup defaultValue="" />}>
        <FieldLegend variant="label">Priority</FieldLegend>
        <FieldItem className="items-center">
          <RadioGroupItem value="low" />
          <FieldLabel>Low</FieldLabel>
        </FieldItem>
        <FieldItem className="items-center">
          <RadioGroupItem value="high" />
          <FieldLabel>High</FieldLabel>
        </FieldItem>
      </FieldSet>
      <FieldError errors={[{ message: "Pick a priority." }]} />
    </Field>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("radiogroup", { name: "Priority" })
    await expect(group).toHaveAttribute("data-slot", "field-set")
    const low = canvas.getByRole("radio", { name: "Low" })
    await expect(low).toHaveAttribute("aria-invalid", "true")
    await expect(low).toHaveAccessibleDescription("Pick a priority.")
    await userEvent.click(canvas.getByText("High"))
    await expect(canvas.getByRole("radio", { name: "High" })).toBeChecked()
  },
}

export const SectionText: Story = {
  render: () => (
    <FieldGroup className="w-80">
      <FieldSet aria-describedby="owner-text">
        <FieldLegend>Owner</FieldLegend>
        <FieldText id="owner-text">
          The first member, who can manage the workspace.
        </FieldText>
        <Field>
          <FieldLabel>Owner email</FieldLabel>
          <Input type="email" />
        </Field>
      </FieldSet>
      <div className="flex flex-col gap-1">
        <FieldTitle>Storage</FieldTitle>
        <FieldText>Space for uploaded files.</FieldText>
      </div>
    </FieldGroup>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("group", { name: "Owner" })
    ).toHaveAccessibleDescription(
      "The first member, who can manage the workspace."
    )
    await expect(
      canvas.getByRole("textbox", { name: "Owner email" })
    ).not.toHaveAttribute("aria-describedby")
    const text = canvas.getByText("Space for uploaded files.")
    await expect(text.tagName).toBe("P")
    await expect(text).toHaveAttribute("data-slot", "field-text")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => (
    <FieldSet className="w-72">
      <FieldLegend variant="label">Account details</FieldLegend>
      <Field disabled>
        <FieldLabel>Organization</FieldLabel>
        <Input defaultValue="Lumenworks" />
      </Field>
      <FieldSeparator>Notifications</FieldSeparator>
      <Field orientation="horizontal" className="min-h-9">
        <Checkbox />
        <FieldContent>
          <FieldLabel>Send updates</FieldLabel>
          <FieldDescription>Email when settings change.</FieldDescription>
        </FieldContent>
      </Field>
      <FieldTitle>Account contact</FieldTitle>
    </FieldSet>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Organization" })
    await expect(input).toBeDisabled()
    const checkbox = canvas.getByRole("checkbox", { name: "Send updates" })
    await userEvent.tab()
    await expect(checkbox).toHaveFocus()
    await expect(checkbox).toHaveAccessibleDescription(
      "Email when settings change."
    )
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    const theme = getComputedStyle(html)
    const label = canvas.getByText("Organization")
    await expect(getComputedStyle(label).fontWeight).toBe(
      theme.getPropertyValue("--control-font-weight").trim()
    )
    const line = canvas.getByText("Notifications").previousElementSibling!
    await expect(getComputedStyle(line).height).toBe(
      theme.getPropertyValue("--surface-border-width").trim()
    )
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
