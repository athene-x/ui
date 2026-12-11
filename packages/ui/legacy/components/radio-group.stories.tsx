import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Direction } from "@athene-x/ui/components/direction"
import { Label } from "@athene-x/ui/components/label"
import { RadioGroup, RadioGroupItem } from "@athene-x/ui/components/radio-group"

const meta = {
  title: "Components/RadioGroup",
  component: RadioGroup<string>,
} satisfies Meta<typeof RadioGroup<string>>

export default meta
type Story = StoryObj<typeof meta>

const choices = [
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone", disabled: true },
  { value: "chat", label: "Chat" },
] as const

function ContactChoices() {
  return choices.map((choice) => (
    <div key={choice.value} className="flex min-h-8 items-center gap-2">
      <RadioGroupItem
        id={choice.value}
        value={choice.value}
        disabled={"disabled" in choice}
      />
      <Label htmlFor={choice.value}> {choice.label}</Label>
    </div>
  ))
}

export const KeyboardAndForm: Story = {
  render: () => (
    <form aria-label="Contact preference">
      <RadioGroup
        aria-label="Contact method"
        name="contact"
        defaultValue="email"
      >
        <ContactChoices />
      </RadioGroup>
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByRole<HTMLFormElement>("form", {
      name: "Contact preference",
    })
    const email = canvas.getByRole("radio", { name: "Email" })
    const phone = canvas.getByRole("radio", { name: "Phone" })
    const chat = canvas.getByRole("radio", { name: "Chat" })
    await userEvent.tab()
    await expect(email).toHaveFocus()
    await expect(new FormData(form).get("contact")).toBe("email")
    await expect(phone).toHaveAttribute("aria-disabled", "true")
    await userEvent.keyboard("{ArrowDown}")
    await expect(chat).toHaveFocus()
    await expect(chat).toBeChecked()
    await expect(new FormData(form).get("contact")).toBe("chat")
    await userEvent.click(canvas.getByText("Email"))
    await expect(email).toBeChecked()
  },
}

export const ReadOnly: Story = {
  render: () => (
    <RadioGroup aria-label="Contact method" defaultValue="email" readOnly>
      <ContactChoices />
    </RadioGroup>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("radiogroup")
    await expect(group).toHaveAttribute("aria-readonly", "true")
    await userEvent.click(canvas.getByText("Chat"))
    await expect(canvas.getByRole("radio", { name: "Email" })).toBeChecked()
  },
}

export const Wraps: Story = {
  render: () => (
    <RadioGroup
      aria-label="Contact method"
      defaultValue="email"
      orientation="horizontal"
      className="w-24"
    >
      <ContactChoices />
    </RadioGroup>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("radiogroup")
    await expect(getComputedStyle(group).flexWrap).toBe("wrap")
    const radios = canvas.getAllByRole("radio")
    await expect(radios[2]!.getBoundingClientRect().top).toBeGreaterThan(
      radios[0]!.getBoundingClientRect().top
    )
    await expect(group.scrollWidth).toBe(group.clientWidth)
  },
}

const valueChange = fn()

export const Controlled: Story = {
  beforeEach: () => valueChange.mockClear(),
  render: function Example() {
    const [value, setValue] = useState("email")
    return (
      <div className="grid gap-3">
        <RadioGroup
          aria-label="Contact method"
          value={value}
          onValueChange={(next) => {
            valueChange(next)
            setValue(next)
          }}
        >
          <ContactChoices />
        </RadioGroup>
        <Button variant="outline" onClick={() => setValue("email")}>
          Reset
        </Button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const email = canvas.getByRole("radio", { name: "Email" })
    const phone = canvas.getByRole("radio", { name: "Phone" })
    const chat = canvas.getByRole("radio", { name: "Chat" })
    await expect(email).toBeChecked()
    await userEvent.click(phone)
    await expect(valueChange).not.toHaveBeenCalled()
    await userEvent.click(chat)
    await expect(valueChange).toHaveBeenLastCalledWith("chat")
    await expect(chat).toBeChecked()
    await expect(chat).toHaveAttribute("data-slot", "radio-group-item")
    await expect(
      chat.querySelector('[data-slot="radio-group-indicator"]')
    ).toBeVisible()
    await waitFor(() =>
      expect(
        email.querySelector('[data-slot="radio-group-indicator"]')
      ).toBeNull()
    )
    // Arrow keys wrap and skip the disabled choice.
    await userEvent.keyboard("{ArrowDown}")
    await expect(email).toHaveFocus()
    await expect(valueChange).toHaveBeenLastCalledWith("email")
    await userEvent.keyboard("{ArrowUp}")
    await expect(chat).toBeChecked()
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }))
    await expect(email).toBeChecked()
    await expect(valueChange).toHaveBeenCalledTimes(3)
  },
}

export const DisabledAndInvalid: Story = {
  render: () => (
    <div className="grid gap-4">
      <RadioGroup aria-label="Locked" defaultValue="a" disabled>
        <RadioGroupItem value="a" aria-label="Locked A" />
        <RadioGroupItem value="b" aria-label="Locked B" />
      </RadioGroup>
      <RadioGroup aria-label="Required">
        <RadioGroupItem value="a" aria-label="Missing" aria-invalid="true" />
        <RadioGroupItem value="b" aria-label="Fine" />
      </RadioGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("radiogroup", { name: "Locked" })
    const lockedA = canvas.getByRole("radio", { name: "Locked A" })
    const lockedB = canvas.getByRole("radio", { name: "Locked B" })
    await expect(group).toHaveAttribute("data-orientation", "vertical")
    await expect(getComputedStyle(group).display).toBe("grid")
    await expect(lockedB).toHaveAttribute("aria-disabled", "true")
    await expect(getComputedStyle(lockedB).cursor).toBe("not-allowed")
    await userEvent.click(lockedB, { pointerEventsCheck: 0 })
    await expect(lockedA).toBeChecked()
    await expect(lockedB).not.toBeChecked()

    const missing = canvas.getByRole("radio", { name: "Missing" })
    const fine = canvas.getByRole("radio", { name: "Fine" })
    await expect(missing).toBeInvalid()
    await expect(getComputedStyle(missing).borderTopColor).not.toBe(
      getComputedStyle(fine).borderTopColor
    )
    await userEvent.click(fine)
    await expect(fine).toBeChecked()
    await expect(missing).not.toBeChecked()
  },
}

export const RightToLeft: Story = {
  render: () => (
    <Direction direction="rtl">
      <RadioGroup
        aria-label="طريقة التواصل"
        defaultValue="email"
        orientation="horizontal"
      >
        <ContactChoices />
      </RadioGroup>
    </Direction>
  ),
  play: async ({ canvas }) => {
    const email = canvas.getByRole("radio", { name: "Email" })
    const chat = canvas.getByRole("radio", { name: "Chat" })
    await expect(email.getBoundingClientRect().left).toBeGreaterThan(
      chat.getBoundingClientRect().left
    )
    await userEvent.tab()
    await expect(email).toHaveFocus()
    // Arrow keys follow the reading direction.
    await userEvent.keyboard("{ArrowLeft}")
    await expect(chat).toBeChecked()
    await userEvent.keyboard("{ArrowRight}")
    await expect(email).toBeChecked()
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme, index) => (
        <div key={theme} data-theme={theme} className="bg-background p-2">
          <RadioGroup aria-label={theme} defaultValue="yes">
            <RadioGroupItem
              value="yes"
              aria-label="ใช่"
              size={(["sm", "default", "lg"] as const)[index]}
            />
          </RadioGroup>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const radios = canvas.getAllByRole("radio", { name: "ใช่" })
    await expect(
      radios.map((radio) => radio.getBoundingClientRect().width)
    ).toEqual([16, 20, 24])
    await expect(
      radios.map((radio) => getComputedStyle(radio).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
  },
}
