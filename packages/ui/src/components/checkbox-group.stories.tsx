import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent } from "storybook/test"

import { Checkbox } from "@athene-x/ui/components/checkbox"
import { CheckboxGroup } from "@athene-x/ui/components/checkbox-group"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@athene-x/ui/components/field"

const meta = {
  title: "Components/CheckboxGroup",
  component: CheckboxGroup,
} satisfies Meta<typeof CheckboxGroup>

export default meta
type Story = StoryObj<typeof meta>

const channels = [
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
  { value: "line", label: "LINE" },
]

export const InFieldSet: Story = {
  render: function Example() {
    const [value, setValue] = useState<string[]>(["email"])
    return (
      <Field className="w-64">
        <FieldSet
          render={<CheckboxGroup value={value} onValueChange={setValue} />}
        >
          <FieldLegend variant="label">Notify by</FieldLegend>
          {channels.map((channel) => (
            <FieldItem key={channel.value}>
              <Checkbox value={channel.value} />
              <FieldLabel>{channel.label}</FieldLabel>
            </FieldItem>
          ))}
        </FieldSet>
        <output aria-label="Selected">{value.join(",")}</output>
      </Field>
    )
  },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Notify by" })
    await expect(group).toHaveAttribute("data-slot", "field-set")
    const email = canvas.getByRole("checkbox", { name: "Email" })
    const sms = canvas.getByRole("checkbox", { name: "SMS" })
    await expect(email).toBeChecked()
    await userEvent.click(canvas.getByText("SMS"))
    await expect(sms).toBeChecked()
    await expect(canvas.getByLabelText("Selected")).toHaveTextContent(
      "email,sms"
    )
    await userEvent.click(email)
    await expect(canvas.getByLabelText("Selected")).toHaveTextContent("sms")
  },
}

export const Invalid: Story = {
  render: function Example() {
    const [value, setValue] = useState<string[]>([])
    const invalid = value.length === 0
    return (
      <Field invalid={invalid} className="w-64">
        <FieldSet
          render={<CheckboxGroup value={value} onValueChange={setValue} />}
        >
          <FieldLegend variant="label">Notify by</FieldLegend>
          {channels.map((channel) => (
            <FieldItem key={channel.value}>
              <Checkbox value={channel.value} />
              <FieldLabel>{channel.label}</FieldLabel>
            </FieldItem>
          ))}
        </FieldSet>
        <FieldDescription>Pick every channel to use.</FieldDescription>
        <FieldError
          errors={invalid ? [{ message: "Pick at least one channel." }] : []}
        />
      </Field>
    )
  },
  play: async ({ canvas }) => {
    const email = canvas.getByRole("checkbox", { name: "Email" })
    await expect(email).toHaveAttribute("aria-invalid", "true")
    await expect(email).toHaveAccessibleDescription(/Pick at least one/)
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Pick at least one channel."
    )
    await userEvent.click(email)
    await expect(email).not.toHaveAttribute("aria-invalid")
    await expect(canvas.queryByRole("alert")).toBeNull()
    await expect(email).toHaveAccessibleDescription(
      "Pick every channel to use."
    )
  },
}

export const HorizontalAndDisabled: Story = {
  render: () => (
    <Field className="w-80">
      <FieldSet
        disabled
        render={
          <CheckboxGroup orientation="horizontal" defaultValue={["sms"]} />
        }
      >
        <FieldLegend variant="label">Notify by</FieldLegend>
        {channels.map((channel) => (
          <FieldItem key={channel.value} className="items-center">
            <Checkbox value={channel.value} />
            <FieldLabel>{channel.label}</FieldLabel>
          </FieldItem>
        ))}
      </FieldSet>
    </Field>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Notify by" })
    await expect(group).toHaveAttribute("data-orientation", "horizontal")
    await expect(getComputedStyle(group).display).toBe("flex")
    for (const name of ["Email", "SMS", "LINE"]) {
      await expect(canvas.getByRole("checkbox", { name })).toHaveAttribute(
        "aria-disabled",
        "true"
      )
    }
    await expect(canvas.getByRole("checkbox", { name: "SMS" })).toBeChecked()
  },
}

const onValueChange = fn()
const allChannels = channels.map((channel) => channel.value)

export const SelectAll: Story = {
  beforeEach: () => onValueChange.mockClear(),
  render: function Example() {
    const [value, setValue] = useState<string[]>(["email"])
    return (
      <Field className="w-64">
        <CheckboxGroup
          aria-label="Channels"
          allValues={allChannels}
          value={value}
          onValueChange={(next) => {
            onValueChange(next)
            setValue(next)
          }}
        >
          <FieldItem>
            <Checkbox parent />
            <FieldLabel>All channels</FieldLabel>
          </FieldItem>
          {channels.map((channel) => (
            <FieldItem key={channel.value}>
              <Checkbox value={channel.value} />
              <FieldLabel>{channel.label}</FieldLabel>
            </FieldItem>
          ))}
        </CheckboxGroup>
      </Field>
    )
  },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Channels" })
    await expect(group).toHaveAttribute("data-slot", "checkbox-group")
    await expect(group).toHaveAttribute("data-orientation", "vertical")
    await expect(getComputedStyle(group).display).toBe("grid")

    const all = canvas.getByRole("checkbox", { name: "All channels" })
    const line = canvas.getByRole("checkbox", { name: "LINE" })
    await expect(all).toBePartiallyChecked()

    await userEvent.click(all)
    await expect(onValueChange.mock.lastCall![0]).toEqual(allChannels)
    await expect(all).toBeChecked()
    await expect(line).toBeChecked()

    await userEvent.click(line)
    await expect(onValueChange.mock.lastCall![0]).toEqual(["email", "sms"])
    await expect(all).toBePartiallyChecked()

    await userEvent.tab({ shift: true })
    await userEvent.tab({ shift: true })
    await userEvent.tab({ shift: true })
    await expect(all).toHaveFocus()
    await userEvent.keyboard(" ")
    await userEvent.keyboard(" ")
    await expect(onValueChange.mock.lastCall![0]).toEqual([])
    await expect(all).not.toBeChecked()
    await expect(all).not.toBePartiallyChecked()
  },
}
