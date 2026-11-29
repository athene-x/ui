import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, userEvent } from "storybook/test"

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
