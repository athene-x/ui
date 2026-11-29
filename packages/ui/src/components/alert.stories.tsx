import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconInfoCircle } from "@tabler/icons-react"
import { useState } from "react"
import { expect, userEvent } from "storybook/test"

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@athene-x/ui/components/alert"
import { Button } from "@athene-x/ui/components/button"

const meta = {
  title: "Components/Alert",
  component: Alert,
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

const tones = ["default", "info", "success", "warning", "destructive"] as const

export const Tones: Story = {
  render: () => (
    <div className="grid gap-2">
      {tones.map((tone) => (
        <Alert tone={tone} key={tone} size="sm" icon={<IconInfoCircle />}>
          <AlertTitle render={<h2>{tone}</h2>} />
          <AlertDescription>
            Contact your workspace administrator.
          </AlertDescription>
        </Alert>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const alerts = canvas
      .getAllByRole("heading", { level: 2 })
      .map((title) => title.closest("[data-slot=alert]")!)
    await expect(canvas.queryByRole("alert")).toBeNull()
    await expect(
      new Set(alerts.map((alert) => getComputedStyle(alert).backgroundColor))
        .size
    ).toBe(tones.length)
    await expect(getComputedStyle(alerts[0]!).paddingLeft).toBe("16px")
    await expect(
      alerts[0]!.querySelector("svg")!.parentElement
    ).toHaveAttribute("aria-hidden", "true")
  },
}

export const Retry: Story = {
  render: function RetryExample() {
    const [message, setMessage] = useState("Your changes could not be saved.")
    return (
      <Alert tone="destructive" className="w-52">
        <AlertTitle>Connection error</AlertTitle>
        <AlertDescription role="alert">{message}</AlertDescription>
        <AlertAction>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setMessage("Still offline.")}
          >
            Try again
          </Button>
        </AlertAction>
      </Alert>
    )
  },
  play: async ({ canvas }) => {
    const status = canvas.getByRole("alert")
    await expect(status).toHaveTextContent("Your changes could not be saved.")
    await userEvent.tab()
    const retry = canvas.getByRole("button", { name: "Try again" })
    await expect(retry).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(status).toHaveTextContent("Still offline.")
    await expect(retry).toHaveFocus()
    await expect(
      getComputedStyle(status.closest("[data-slot=alert]")!).paddingLeft
    ).toBe("24px")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="w-36 bg-background p-2">
          <Alert tone="warning" size="sm" icon={<IconInfoCircle />}>
            <AlertDescription>โปรดตรวจสอบข้อมูลและลองอีกครั้ง</AlertDescription>
          </Alert>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const alerts = [...canvasElement.querySelectorAll("[data-slot=alert]")]
    await expect(
      alerts.map((alert) => getComputedStyle(alert).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    for (const alert of alerts) {
      await expect(alert.scrollWidth).toBe(alert.clientWidth)
      await expect(alert).toHaveTextContent("โปรดตรวจสอบข้อมูลและลองอีกครั้ง")
    }
  },
}
