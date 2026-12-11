import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconAlertTriangle, IconInfoCircle, IconX } from "@tabler/icons-react"
import { useState } from "react"
import { expect, fn, userEvent, within } from "storybook/test"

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

const variants = [
  "default",
  "info",
  "success",
  "warning",
  "destructive",
] as const

export const Variants: Story = {
  render: () => (
    <div className="grid gap-2">
      {variants.map((variant) => (
        <Alert
          variant={variant}
          key={variant}
          size="sm"
          icon={<IconInfoCircle />}
        >
          <AlertTitle render={<h2>{variant}</h2>} />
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
    ).toBe(variants.length)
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
      <Alert variant="destructive" className="w-52">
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
          <Alert variant="warning" size="sm" icon={<IconInfoCircle />}>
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

export const TitleAndDescription: Story = {
  render: () => (
    <Alert className="w-80">
      <AlertTitle>Scheduled maintenance</AlertTitle>
      <AlertDescription>
        The service pauses on Sunday from 01:00 to 03:00.
      </AlertDescription>
    </Alert>
  ),
  play: async ({ canvas, canvasElement }) => {
    const title = canvas.getByText("Scheduled maintenance")
    const description = canvas.getByText(/pauses on Sunday/)
    await expect(canvasElement.querySelector("[aria-hidden]")).toBeNull()
    await expect(getComputedStyle(title).fontSize).toBe("16px")
    await expect(getComputedStyle(title).fontWeight).toBe("600")
    await expect(getComputedStyle(description).fontSize).toBe("14px")
    await expect(
      description.getBoundingClientRect().top -
        title.getBoundingClientRect().bottom
    ).toBe(4)
    const alert = title.closest<HTMLElement>("[data-slot=alert]")!
    await expect(title.getBoundingClientRect().left).toBe(
      alert.getBoundingClientRect().left +
        parseFloat(getComputedStyle(alert).borderLeftWidth) +
        24
    )
  },
}

export const TitleOnly: Story = {
  render: () => (
    <Alert variant="success" icon={<IconInfoCircle />} className="w-80">
      <AlertTitle>Backup complete</AlertTitle>
    </Alert>
  ),
  play: async ({ canvas, canvasElement }) => {
    const title = canvas.getByText("Backup complete")
    const icon = canvasElement.querySelector("svg")!
    await expect(icon.getBoundingClientRect().width).toBe(20)
    const titleBox = title.getBoundingClientRect()
    const iconBox = icon.getBoundingClientRect()
    await expect(
      Math.abs(
        iconBox.top + iconBox.height / 2 - (titleBox.top + titleBox.height / 2)
      )
    ).toBeLessThanOrEqual(1)
    await expect(titleBox.left - iconBox.right).toBe(12)
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="grid w-80 gap-2">
      {(["default", "sm"] as const).map((size) => (
        <Alert key={size} size={size} icon={<IconInfoCircle />}>
          <AlertTitle>{size}</AlertTitle>
          <AlertDescription>Padding changes, text does not.</AlertDescription>
        </Alert>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const alert = (name: string) =>
      canvas.getByText(name).closest<HTMLElement>("[data-slot=alert]")!
    await expect(getComputedStyle(alert("default")).padding).toBe("24px")
    await expect(getComputedStyle(alert("sm")).padding).toBe("16px")
    for (const size of ["default", "sm"]) {
      await expect(
        alert(size).querySelector("svg")!.getBoundingClientRect().width
      ).toBe(20)
      await expect(getComputedStyle(canvas.getByText(size)).fontSize).toBe(
        "16px"
      )
    }
  },
}

export const LongContent: Story = {
  render: () => (
    <Alert variant="warning" icon={<IconAlertTriangle />} className="w-40">
      <AlertTitle>ใบรับรองใกล้หมดอายุ</AlertTitle>
      <AlertDescription>
        CertificateRenewalRequiredBeforeTheEndOfTheMonth
        กรุณาต่ออายุใบรับรองก่อนสิ้นเดือนเพื่อไม่ให้บริการหยุดชะงัก
      </AlertDescription>
    </Alert>
  ),
  play: async ({ canvas, canvasElement }) => {
    const alert = canvasElement.querySelector<HTMLElement>("[data-slot=alert]")!
    const title = canvas.getByText("ใบรับรองใกล้หมดอายุ")
    const icon = alert.querySelector("svg")!
    await expect(alert.getBoundingClientRect().width).toBe(160)
    await expect(alert.scrollWidth).toBe(alert.clientWidth)
    await expect(icon.getBoundingClientRect().width).toBe(20)
    await expect(icon.getBoundingClientRect().top).toBeLessThan(
      title.getBoundingClientRect().bottom
    )
    const description = canvas.getByText(/CertificateRenewalRequired/)
    await expect(description.getBoundingClientRect().height).toBeGreaterThan(
      parseFloat(getComputedStyle(description).lineHeight) * 3
    )
  },
}

export const LinksAndParagraphs: Story = {
  render: () => (
    <Alert variant="info" className="w-80">
      <AlertTitle>Plan limit reached</AlertTitle>
      <AlertDescription>
        <p>You have used all 5 seats on the Starter plan.</p>
        <p>
          <a href="#billing">Upgrade your plan</a> to invite more people.
        </p>
      </AlertDescription>
    </Alert>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Upgrade your plan" })
    await expect(getComputedStyle(link).textDecorationLine).toBe("underline")
    const [first, second] = canvas.getAllByText(/./, { selector: "p" })
    await expect(getComputedStyle(first!).marginTop).toBe("0px")
    await expect(getComputedStyle(second!).marginTop).toBe("8px")
    await userEvent.tab()
    await expect(link).toHaveFocus()
  },
}

const dismiss = fn()

export const Dismissible: Story = {
  beforeEach: () => dismiss.mockClear(),
  render: function DismissibleExample() {
    const [open, setOpen] = useState(true)
    if (!open) return <p>แจ้งเตือนถูกปิดแล้ว</p>
    return (
      <Alert
        variant="info"
        icon={<IconInfoCircle />}
        className="w-80"
        render={<section aria-label="การแจ้งเตือน" />}
      >
        <div className="flex items-start justify-between gap-2">
          <AlertTitle>มีเวอร์ชันใหม่</AlertTitle>
          <Button
            variant="ghost"
            size="icon-xs"
            className="-me-1 -mt-1 shrink-0"
            aria-label="ปิดการแจ้งเตือน"
            onClick={() => {
              dismiss()
              setOpen(false)
            }}
          >
            <IconX />
          </Button>
        </div>
        <AlertDescription>โหลดหน้าใหม่เพื่อใช้เวอร์ชันล่าสุด</AlertDescription>
      </Alert>
    )
  },
  play: async ({ canvas }) => {
    const region = canvas.getByRole("region", { name: "การแจ้งเตือน" })
    const close = within(region).getByRole("button", { name: "ปิดการแจ้งเตือน" })
    const title = within(region).getByText("มีเวอร์ชันใหม่")
    await expect(close.getBoundingClientRect().right).toBeLessThanOrEqual(
      region.getBoundingClientRect().right - 20
    )
    await expect(close.getBoundingClientRect().top).toBeLessThanOrEqual(
      title.getBoundingClientRect().top
    )
    await userEvent.tab()
    await expect(close).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(dismiss).toHaveBeenCalledOnce()
    await expect(region).not.toBeInTheDocument()
    await expect(canvas.getByText("แจ้งเตือนถูกปิดแล้ว")).toBeVisible()
  },
}

export const LiveStatus: Story = {
  render: function LiveStatusExample() {
    const [saved, setSaved] = useState(false)
    return (
      <div className="grid w-80 gap-3">
        <Button className="justify-self-start" onClick={() => setSaved(true)}>
          Save
        </Button>
        <Alert
          render={<output />}
          variant={saved ? "success" : "default"}
          size="sm"
        >
          <AlertDescription>
            {saved ? "บันทึกแล้ว" : "ยังไม่ได้บันทึก"}
          </AlertDescription>
        </Alert>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const status = canvas.getByRole("status")
    await expect(status).toHaveTextContent("ยังไม่ได้บันทึก")
    await expect(canvas.queryByRole("alert")).toBeNull()
    const before = getComputedStyle(status).backgroundColor
    await userEvent.click(canvas.getByRole("button", { name: "Save" }))
    await expect(status).toHaveTextContent("บันทึกแล้ว")
    await expect(getComputedStyle(status).backgroundColor).not.toBe(before)
  },
}

export const RenderProp: Story = {
  render: () => (
    <Alert
      variant="destructive"
      render={<section aria-labelledby="danger-title" className="mt-2" />}
    >
      <AlertTitle
        render={
          <h3 id="danger-title" className="uppercase">
            Delete workspace
          </h3>
        }
      />
      <AlertDescription render={<p />}>
        This removes every project and cannot be undone.
      </AlertDescription>
      <AlertAction render={<footer />}>
        <Button variant="destructive" size="sm">
          Delete
        </Button>
      </AlertAction>
    </Alert>
  ),
  play: async ({ canvas }) => {
    const region = canvas.getByRole("region", { name: "Delete workspace" })
    await expect(region.tagName).toBe("SECTION")
    await expect(region).toHaveAttribute("data-slot", "alert")
    await expect(region).toHaveClass("mt-2")
    await expect(getComputedStyle(region).marginTop).toBe("8px")
    const title = canvas.getByRole("heading", { level: 3 })
    await expect(title).toHaveAttribute("data-slot", "alert-title")
    await expect(getComputedStyle(title).textTransform).toBe("uppercase")
    await expect(getComputedStyle(title).fontWeight).toBe("600")
    await expect(canvas.getByText(/cannot be undone/).tagName).toBe("P")
    const footer = region.querySelector("footer")!
    await expect(footer).toHaveAttribute("data-slot", "alert-action")
    await expect(getComputedStyle(footer).marginTop).toBe("8px")
  },
}
