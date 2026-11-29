import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, userEvent, waitFor } from "storybook/test"

import { Direction } from "@athene-x/ui/components/direction"
import { Label } from "@athene-x/ui/components/label"
import { Switch } from "@athene-x/ui/components/switch"

const meta = {
  title: "Components/Switch",
  component: Switch,
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

export const FormControl: Story = {
  render: () => (
    <form
      aria-label="Notification preferences"
      className="flex min-h-9 items-center gap-2"
    >
      <Switch
        id="email-notifications"
        name="email"
        value="on"
        uncheckedValue="off"
      />
      <Label htmlFor="email-notifications">Email notifications</Label>
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByRole<HTMLFormElement>("form")
    const control = canvas.getByRole("switch", { name: "Email notifications" })
    const thumb = control.querySelector("[data-slot=switch-thumb]")!
    const off = thumb.getBoundingClientRect().left
    await expect(new FormData(form).get("email")).toBe("off")
    await userEvent.tab()
    await expect(control).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(control).toBeChecked()
    await expect(new FormData(form).get("email")).toBe("on")
    await waitFor(() =>
      expect(thumb.getBoundingClientRect().left).toBeGreaterThan(off + 12)
    )
    await userEvent.click(canvas.getByText("Email notifications"))
    await expect(control).not.toBeChecked()
  },
}

export const DisabledAndReadOnly: Story = {
  render: () => (
    <div className="flex gap-4">
      <Switch disabled defaultChecked aria-label="Notifications unavailable" />
      <Switch readOnly defaultChecked aria-label="Notifications required" />
    </div>
  ),
  play: async ({ canvas }) => {
    const disabled = canvas.getByRole("switch", {
      name: "Notifications unavailable",
    })
    const readOnly = canvas.getByRole("switch", {
      name: "Notifications required",
    })
    await expect(disabled).toHaveAttribute("aria-disabled", "true")
    await userEvent.tab()
    await expect(readOnly).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(readOnly).toBeChecked()
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-3">
      {(["bold", "soft", "editorial"] as const).map((theme, index) => (
        <Direction
          key={theme}
          direction="rtl"
          data-theme={theme}
          className="bg-background p-2"
        >
          <Switch
            aria-label="الإشعارات"
            size={(["sm", "default", "lg"] as const)[index]}
            defaultChecked
          />
        </Direction>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const controls = canvas.getAllByRole("switch", { name: "الإشعارات" })
    await expect(
      controls.map((control) => control.getBoundingClientRect().width)
    ).toEqual([32, 40, 48])
    await expect(
      controls.map((control) => getComputedStyle(control).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    for (const control of controls) {
      const thumb = control.querySelector("[data-slot=switch-thumb]")!
      await expect(
        thumb.getBoundingClientRect().left -
          control.getBoundingClientRect().left
      ).toBe(parseFloat(getComputedStyle(control).borderLeftWidth) + 2)
    }
  },
}
