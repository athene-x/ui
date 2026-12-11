import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Direction } from "@athene-x/ui/components/direction"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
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

const onCheckedChange = fn()

export const Controlled: Story = {
  beforeEach: () => onCheckedChange.mockClear(),
  render: function ControlledExample() {
    const [checked, setChecked] = useState(false)
    return (
      <div className="flex items-center gap-3">
        <Switch
          checked={checked}
          onCheckedChange={(next, details) => {
            onCheckedChange(next, details.reason)
            setChecked(next)
          }}
          aria-label="โหมดมืด"
        />
        <output className="text-sm">{checked ? "เปิด" : "ปิด"}</output>
        <Button
          size="sm"
          variant="outline"
          disabled={!checked}
          onClick={() => setChecked(false)}
        >
          Reset
        </Button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const control = canvas.getByRole("switch", { name: "โหมดมืด" })
    const status = canvas.getByRole("status")
    await expect(control).not.toBeChecked()
    await expect(status).toHaveTextContent("ปิด")
    await userEvent.click(control)
    await expect(control).toBeChecked()
    await expect(status).toHaveTextContent("เปิด")
    await expect(onCheckedChange).toHaveBeenCalledWith(true, "none")
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }))
    await expect(control).not.toBeChecked()
    await expect(onCheckedChange).toHaveBeenCalledTimes(1)
    await userEvent.click(control)
    await expect(onCheckedChange).toHaveBeenLastCalledWith(true, "none")
    await userEvent.keyboard(" ")
    await expect(control).not.toBeChecked()
    await expect(onCheckedChange).toHaveBeenLastCalledWith(false, "none")
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Switch key={size} size={size} aria-label={size} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const boxes = ["sm", "default", "lg"].map((name) => {
      const control = canvas.getByRole("switch", { name })
      const thumb = control.querySelector("[data-slot=switch-thumb]")!
      return [
        control.getBoundingClientRect().width,
        control.getBoundingClientRect().height,
        thumb.getBoundingClientRect().width,
      ]
    })
    await expect(boxes).toEqual([
      [32, 20, 12],
      [40, 24, 16],
      [48, 28, 20],
    ])
    for (const name of ["sm", "default", "lg"]) {
      const control = canvas.getByRole("switch", { name })
      await expect(control).toHaveAttribute("data-size", name)
      const thumb = control.querySelector("[data-slot=switch-thumb]")!
      const track = control.getBoundingClientRect()
      const dot = thumb.getBoundingClientRect()
      await expect(
        Math.abs(dot.top + dot.height / 2 - (track.top + track.height / 2))
      ).toBeLessThanOrEqual(0.5)
    }
  },
}

export const DisabledWithLabel: Story = {
  render: () => (
    <div className="grid gap-3">
      <div className="flex items-center gap-2">
        <Switch id="sync-off" disabled />
        <Label htmlFor="sync-off">Background sync</Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="sync-on" disabled defaultChecked />
        <Label htmlFor="sync-on">Two-factor authentication</Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="sync-live" />
        <Label htmlFor="sync-live">Email digest</Label>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const off = canvas.getByRole("switch", { name: "Background sync" })
    const on = canvas.getByRole("switch", {
      name: "Two-factor authentication",
    })
    const live = canvas.getByRole("switch", { name: "Email digest" })
    await expect(on).toBeChecked()
    for (const control of [off, on]) {
      await expect(control).toHaveAttribute("aria-disabled", "true")
      await expect(getComputedStyle(control).opacity).toBe("0.5")
      await expect(getComputedStyle(control).cursor).toBe("not-allowed")
    }
    await expect(getComputedStyle(live).opacity).toBe("1")
    // The sibling label picks up the disabled color through the peer class.
    const liveLabel = getComputedStyle(canvas.getByText("Email digest")).color
    await expect(
      getComputedStyle(canvas.getByText("Background sync")).color
    ).not.toBe(liveLabel)
    await userEvent.click(canvas.getByText("Two-factor authentication"))
    await expect(on).toBeChecked()
    await userEvent.click(canvas.getByText("Background sync"))
    await expect(off).not.toBeChecked()
    await userEvent.tab()
    await expect(live).toHaveFocus()
  },
}

export const WithField: Story = {
  render: () => (
    <form aria-label="Privacy" className="w-80">
      <Field orientation="horizontal" name="analytics">
        <Switch defaultChecked />
        <FieldContent>
          <FieldLabel>แชร์ข้อมูลการใช้งาน</FieldLabel>
          <FieldDescription>ช่วยเราปรับปรุงแอปด้วยข้อมูลที่ไม่ระบุตัวตน</FieldDescription>
        </FieldContent>
      </Field>
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByRole<HTMLFormElement>("form")
    const control = canvas.getByRole("switch", { name: "แชร์ข้อมูลการใช้งาน" })
    await expect(control).toHaveAccessibleDescription(
      "ช่วยเราปรับปรุงแอปด้วยข้อมูลที่ไม่ระบุตัวตน"
    )
    await expect(control).toBeChecked()
    await expect(new FormData(form).get("analytics")).toBe("on")
    const label = canvas.getByText("แชร์ข้อมูลการใช้งาน")
    await expect(label.tagName).toBe("LABEL")
    await expect(control.getBoundingClientRect().top).toBeLessThan(
      label.getBoundingClientRect().bottom
    )
    await expect(control.getBoundingClientRect().left).toBeLessThan(
      label.getBoundingClientRect().left
    )
    await userEvent.click(label)
    await expect(control).not.toBeChecked()
    await expect(new FormData(form).get("analytics")).toBeNull()
  },
}

export const Required: Story = {
  render: () => (
    <form
      aria-label="Consent"
      className="w-80"
      onSubmit={(e) => e.preventDefault()}
    >
      <Field name="terms" validationMode="onChange">
        <div className="flex items-center gap-2">
          <Switch required />
          <FieldLabel>ยอมรับข้อกำหนดการใช้งาน</FieldLabel>
        </div>
        <FieldError match="valueMissing">
          กรุณายอมรับข้อกำหนดก่อนดำเนินการต่อ
        </FieldError>
      </Field>
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByRole<HTMLFormElement>("form")
    const control = canvas.getByRole("switch", { name: "ยอมรับข้อกำหนดการใช้งาน" })
    await expect(control).toHaveAttribute("aria-required", "true")
    await expect(form.checkValidity()).toBe(false)
    await expect(canvas.queryByRole("alert")).toBeNull()
    const validBorder = getComputedStyle(control).borderTopColor
    await userEvent.click(control)
    await userEvent.click(control)
    const error = await canvas.findByRole("alert")
    await expect(error).toHaveTextContent("กรุณายอมรับข้อกำหนดก่อนดำเนินการต่อ")
    await expect(control).toHaveAttribute("aria-invalid", "true")
    // The border colour transitions, so wait for it to settle before comparing.
    await waitFor(() =>
      expect(getComputedStyle(control).borderTopColor).not.toBe(validBorder)
    )
    const invalidBorder = getComputedStyle(control).borderTopColor
    await userEvent.click(control)
    await waitFor(() => expect(error).not.toBeInTheDocument())
    await expect(form.checkValidity()).toBe(true)
    await expect(control).not.toHaveAttribute("aria-invalid")
    await waitFor(() =>
      expect(getComputedStyle(control).borderTopColor).not.toBe(invalidBorder)
    )
  },
}

export const Invalid: Story = {
  render: () => (
    <div className="flex gap-4">
      <Field invalid className="w-56">
        <div className="flex items-center gap-2">
          <Switch />
          <FieldLabel>Enable billing</FieldLabel>
        </div>
        <FieldError errors={[{ message: "Add a payment method first." }]} />
      </Field>
      <Switch aria-label="Valid switch" />
    </div>
  ),
  play: async ({ canvas }) => {
    const invalid = canvas.getByRole("switch", { name: "Enable billing" })
    const valid = canvas.getByRole("switch", { name: "Valid switch" })
    await expect(invalid).toHaveAttribute("aria-invalid", "true")
    await expect(invalid).toHaveAttribute("data-invalid")
    await expect(invalid).toHaveAccessibleDescription(
      "Add a payment method first."
    )
    await expect(getComputedStyle(invalid).borderTopColor).not.toBe(
      getComputedStyle(valid).borderTopColor
    )
    await userEvent.tab()
    await expect(invalid).toHaveFocus()
    await expect(getComputedStyle(invalid).boxShadow).not.toBe(
      getComputedStyle(valid).boxShadow
    )
  },
}

export const RightToLeft: Story = {
  render: () => (
    <Direction direction="rtl" className="flex items-center gap-2">
      <Switch id="rtl-switch" />
      <Label htmlFor="rtl-switch">الوضع الليلي</Label>
    </Direction>
  ),
  play: async ({ canvas }) => {
    const control = canvas.getByRole("switch", { name: "الوضع الليلي" })
    const thumb = control.querySelector("[data-slot=switch-thumb]")!
    const inset = parseFloat(getComputedStyle(control).borderLeftWidth) + 2
    const track = control.getBoundingClientRect()
    // Unchecked rests at the start edge, which is the right in RTL.
    await expect(track.right - thumb.getBoundingClientRect().right).toBe(inset)
    await expect(
      canvas.getByText("الوضع الليلي").getBoundingClientRect().right
    ).toBeLessThan(track.left)
    await userEvent.click(control)
    await expect(control).toBeChecked()
    await waitFor(() =>
      expect(thumb.getBoundingClientRect().left - track.left).toBe(inset)
    )
  },
}

export const LongLabel: Story = {
  render: () => (
    <div className="flex w-40 items-start gap-2">
      <Switch id="long-label" className="mt-0.5" />
      <Label htmlFor="long-label">
        ส่งการแจ้งเตือนทางอีเมลเมื่อมีการเปลี่ยนแปลงการตั้งค่าความปลอดภัยของบัญชี
      </Label>
    </div>
  ),
  play: async ({ canvas }) => {
    const control = canvas.getByRole("switch")
    const label = canvas.getByText(/ส่งการแจ้งเตือน/)
    await expect(control.getBoundingClientRect().width).toBe(40)
    await expect(label.getBoundingClientRect().height).toBeGreaterThan(
      parseFloat(getComputedStyle(label).lineHeight) * 2
    )
    await expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(
      control.getBoundingClientRect().left + 160
    )
    await userEvent.click(label)
    await expect(control).toBeChecked()
  },
}

export const NativeButton: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Switch
        id="native-switch"
        nativeButton
        render={<button type="button" aria-labelledby="native-switch-label" />}
        defaultChecked
      />
      <Label id="native-switch-label" htmlFor="native-switch">
        Compact rows
      </Label>
    </div>
  ),
  play: async ({ canvas }) => {
    const control = canvas.getByRole("switch", { name: "Compact rows" })
    await expect(control.tagName).toBe("BUTTON")
    await expect(control).toHaveAttribute("id", "native-switch")
    await expect(control).toHaveAttribute("type", "button")
    await expect(control).toBeChecked()
    await expect(control.getBoundingClientRect().width).toBe(40)
    await userEvent.click(canvas.getByText("Compact rows"))
    await expect(control).not.toBeChecked()
    await userEvent.keyboard(" ")
    await expect(control).toBeChecked()
  },
}
