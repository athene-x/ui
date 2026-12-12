import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { DirectionProvider } from "@athene-x/ui/components/direction"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { Label } from "@athene-x/ui/components/label"
import { Switch } from "@athene-x/ui/components/switch"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
  type Snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Switch",
  component: Switch,
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

function thumbOf(control: HTMLElement) {
  return control.querySelector<HTMLElement>("[data-slot=switch-thumb]")!
}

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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const form = canvas.getByRole<HTMLFormElement>("form")
    const control = canvas.getByRole("switch", { name: "Email notifications" })
    const thumb = thumbOf(control)
    const off = thumb.getBoundingClientRect().left
    await expect(new FormData(form).get("email")).toBe("off")
    await userEvent.tab()
    await expect(control).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(control).toBeChecked()
    await expect(new FormData(form).get("email")).toBe("on")
    // nova: the default thumb travels 14px.
    await waitFor(() =>
      expect(thumb.getBoundingClientRect().left).toBe(off + 14)
    )
    await userEvent.click(canvas.getByText("Email notifications"))
    await expect(control).not.toBeChecked()
  }),
}

export const DisabledAndReadOnly: Story = {
  render: () => (
    <div className="flex gap-4">
      <Switch disabled defaultChecked aria-label="Notifications unavailable" />
      <Switch readOnly defaultChecked aria-label="Notifications required" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
}

const onCheckedChange = fn()

export const Controlled: Story = {
  beforeEach: () => onCheckedChange.mockClear(),
  render: function ControlledExample() {
    const [checked, setChecked] = React.useState(false)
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Switch key={size} size={size} aria-label={size} />
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const boxes = ["sm", "default", "lg"].map((name) => {
      const control = canvas.getByRole("switch", { name })
      const track = control.getBoundingClientRect()
      const thumb = thumbOf(control).getBoundingClientRect()
      return [track.width, track.height, thumb.width].map(
        (value) => Math.round(value * 10) / 10
      )
    })
    // nova: upstream's sm and default, and lg as far over the default as
    // the default is over sm.
    await expect(boxes).toEqual([
      [24, 14, 12],
      [32, 18.4, 16],
      [40, 22.8, 20],
    ])
    for (const name of ["sm", "default", "lg"]) {
      const control = canvas.getByRole("switch", { name })
      await expect(control).toHaveAttribute("data-size", name)
      const track = control.getBoundingClientRect()
      const dot = thumbOf(control).getBoundingClientRect()
      await expect(
        Math.abs(dot.top + dot.height / 2 - (track.top + track.height / 2))
      ).toBeLessThanOrEqual(0.5)
    }
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
    await userEvent.click(canvas.getByText("Two-factor authentication"))
    await expect(on).toBeChecked()
    await userEvent.click(canvas.getByText("Background sync"))
    await expect(off).not.toBeChecked()
    await userEvent.tab()
    await expect(live).toHaveFocus()
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const form = canvas.getByRole<HTMLFormElement>("form")
    const control = canvas.getByRole("switch", { name: "ยอมรับข้อกำหนดการใช้งาน" })
    await expect(control).toHaveAttribute("aria-required", "true")
    await expect(form.checkValidity()).toBe(false)
    await expect(canvas.queryByRole("alert")).toBeNull()
    await userEvent.click(control)
    await userEvent.click(control)
    const error = await canvas.findByRole("alert")
    await expect(error).toHaveTextContent("กรุณายอมรับข้อกำหนดก่อนดำเนินการต่อ")
    await expect(control).toHaveAttribute("aria-invalid", "true")
    await userEvent.click(control)
    await waitFor(() => expect(error).not.toBeInTheDocument())
    await expect(form.checkValidity()).toBe(true)
    await expect(control).not.toHaveAttribute("aria-invalid")
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
}

export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl" className="flex items-center gap-2">
      <DirectionProvider direction="rtl">
        <Switch id="rtl-switch" />
        <Label htmlFor="rtl-switch">الوضع الليلي</Label>
      </DirectionProvider>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const control = canvas.getByRole("switch", { name: "الوضع الليلي" })
    const thumb = thumbOf(control)
    // nova: upstream's thumb rests on the track's padding edge, inside the
    // 1px border.
    const inset = parseFloat(getComputedStyle(control).borderRightWidth)
    const track = control.getBoundingClientRect()
    // Unchecked rests at the start edge, which is the right in RTL.
    await expect(track.right - thumb.getBoundingClientRect().right).toBe(inset)
    await expect(
      canvas.getByText("الوضع الليلي").getBoundingClientRect().right
    ).toBeLessThan(track.left)
    // Not asserted: where upstream's default thumb lands when checked. Its
    // travel is a physical translate-x, and the CLI adds the rtl: twin only
    // on install; before that (here) the checked thumb leaves the track on
    // the right. Ours adds no rule for upstream's sizes. `lg` carries its
    // own twin: LargeRightToLeft.
    await userEvent.click(control)
    await expect(control).toBeChecked()
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const control = canvas.getByRole("switch")
    const label = canvas.getByText(/ส่งการแจ้งเตือน/)
    // nova: upstream's default track is 32px wide and does not shrink.
    await expect(control.getBoundingClientRect().width).toBe(32)
    await expect(label.getBoundingClientRect().height).toBeGreaterThan(
      parseFloat(getComputedStyle(label).lineHeight) * 2
    )
    await expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(
      control.getBoundingClientRect().left + 160
    )
    await userEvent.click(label)
    await expect(control).toBeChecked()
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const control = canvas.getByRole("switch", { name: "Compact rows" })
    await expect(control.tagName).toBe("BUTTON")
    await expect(control).toHaveAttribute("id", "native-switch")
    await expect(control).toHaveAttribute("type", "button")
    await expect(control).toBeChecked()
    // nova: upstream's default track.
    await expect(control.getBoundingClientRect().width).toBe(32)
    await userEvent.click(canvas.getByText("Compact rows"))
    await expect(control).not.toBeChecked()
    await userEvent.keyboard(" ")
    await expect(control).toBeChecked()
  }),
}

// Upstream's switch, copied from its switch.tsx (scripts/replicas.test.ts
// keeps the copy equal), to compare with.
// upstream-replica: switch Switch
function UpstreamSwitch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default"
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "cn-switch peer group/switch relative inline-flex items-center transition-all outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="cn-switch-thumb pointer-events-none block ring-0 transition-transform"
      />
    </SwitchPrimitive.Root>
  )
}
// end upstream-replica

const upstreamCases = [
  { name: "default", props: {} },
  { name: "checked", props: { defaultChecked: true } },
  { name: "sm", props: { size: "sm" } },
  { name: "sm checked", props: { size: "sm", defaultChecked: true } },
  { name: "disabled", props: { disabled: true, defaultChecked: true } },
  { name: "invalid", props: { "aria-invalid": true } },
] satisfies {
  name: string
  props: React.ComponentProps<typeof UpstreamSwitch>
}[]

/** Base UI's hidden input is placed against the page, not the wrapper. */
function withoutInputs(parts: Snapshot): Snapshot {
  return parts.filter((part) => part.tag !== "INPUT")
}

/**
 * Runs in every style. With upstream's props only (its `sm` and `default`
 * sizes included), Switch renders as upstream's: the same elements with the
 * same classes and attributes, and the same computed style and boxes.
 */
export const SwitchMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map(({ name, props }, index) => (
        <div key={name} className="flex items-start gap-4">
          <div data-testid={`ours-${index}`} className="flex">
            <Switch aria-label={`${name} ours`} {...props} />
          </div>
          <div data-testid={`upstream-${index}`} className="flex">
            <UpstreamSwitch aria-label={`${name} upstream`} {...props} />
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { name }] of upstreamCases.entries()) {
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      const parts = (root: HTMLElement) => [
        ...root.querySelectorAll("[data-slot], input"),
      ]
      const mine = parts(ours)
      const upstream = parts(theirs)
      await expect(mine.length, name).toBe(upstream.length)
      for (const [part, element] of mine.entries()) {
        const other = upstream[part]!
        await expect(element.className, name).toBe(other.className)
        await expect(new Set(element.getAttributeNames()), name).toEqual(
          new Set(other.getAttributeNames())
        )
      }
      await expectSameSnapshot(
        withoutInputs(snapshot(ours)),
        withoutInputs(snapshot(theirs))
      )
    }
  },
}

/** The thumb's distance from the track's left and right edges. */
function insets(control: HTMLElement) {
  const track = control.getBoundingClientRect()
  const thumb = thumbOf(control).getBoundingClientRect()
  return {
    left: Math.round((thumb.left - track.left) * 10) / 10,
    right: Math.round((track.right - thumb.right) * 10) / 10,
  }
}

/**
 * Runs in every style. `lg` is as far over upstream's default as the
 * default is over upstream's sm, in track and thumb, and its thumb rests on
 * and travels to the same insets as the default's; no prop is upstream's
 * default; the caller's className wins over `lg` when written under the same
 * `data-[size=lg]:` (a plain `h-8` loses to `lg`, as it does to upstream's
 * own `data-[size=default]:` sizes).
 */
export const SwitchSizeInEveryStyle: Story = {
  render: () => (
    <div className="grid w-fit gap-3">
      {(["sm", "default", "lg"] as const).map((size) => (
        <div key={size} className="flex items-center gap-4">
          <Switch size={size} aria-label={size} />
          <Switch size={size} defaultChecked aria-label={`${size} checked`} />
        </div>
      ))}
      <div className="flex items-center gap-4">
        <UpstreamSwitch aria-label="upstream" />
        <UpstreamSwitch defaultChecked aria-label="upstream checked" />
      </div>
      <Switch
        size="lg"
        className="data-[size=lg]:h-8 data-[size=lg]:w-16"
        aria-label="caller"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const control = (name: string) => canvas.getByRole("switch", { name })
    const size = (name: string) => {
      const track = control(name).getBoundingClientRect()
      const thumb = thumbOf(control(name)).getBoundingClientRect()
      return [track.width, track.height, thumb.width, thumb.height]
    }
    const [sm, base, lg] = ["sm", "default", "lg"].map(size)
    for (const [index, value] of lg!.entries()) {
      await expect(value - base![index]!).toBeCloseTo(
        base![index]! - sm![index]!,
        1
      )
    }
    await expect(lg![0]).toBeGreaterThan(base![0]!)
    // Off, the thumb rests at the start edge; on, it reaches the end edge.
    await expect(insets(control("lg")).left).toBe(
      insets(control("default")).left
    )
    await expect(insets(control("lg checked")).right).toBe(
      insets(control("default checked")).right
    )

    await expect(size("default")).toEqual(size("upstream"))
    await expect(insets(control("default checked"))).toEqual(
      insets(control("upstream checked"))
    )

    await expect(control("caller").getBoundingClientRect().height).toBe(32)
    await expect(control("caller").getBoundingClientRect().width).toBe(64)
  },
}

/**
 * Runs in every style (Review Focus 4). Inside `dir="rtl"` an `lg` thumb
 * rests at the right edge when off and reaches the left edge when on, with
 * the same insets as in a left-to-right page, mirrored.
 */
export const LargeRightToLeft: Story = {
  render: () => (
    <div className="grid w-fit gap-3">
      <div className="flex items-center gap-4">
        <Switch size="lg" aria-label="ltr off" />
        <Switch size="lg" defaultChecked aria-label="ltr on" />
      </div>
      <div dir="rtl" className="flex items-center gap-4">
        <DirectionProvider direction="rtl">
          <Switch size="lg" aria-label="rtl off" />
          <Switch size="lg" defaultChecked aria-label="rtl on" />
        </DirectionProvider>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const at = (name: string) => insets(canvas.getByRole("switch", { name }))
    const mirrored = (name: string) => {
      const { left, right } = at(name)
      return { left: right, right: left }
    }
    // Off rests at the start edge; on reaches the end edge.
    await expect(at("ltr off").left).toBeLessThan(at("ltr off").right)
    await expect(at("rtl off").right).toBeLessThan(at("rtl off").left)
    await expect(at("rtl off")).toEqual(mirrored("ltr off"))
    await expect(at("rtl on")).toEqual(mirrored("ltr on"))
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-fit grid-cols-4 items-center gap-4">
      {(["sm", "default", "lg"] as const).map((size) => (
        <React.Fragment key={size}>
          <Switch size={size} aria-label={`${size} off`} />
          <Switch size={size} defaultChecked aria-label={`${size} on`} />
          <Switch
            size={size}
            disabled
            defaultChecked
            aria-label={`${size} disabled`}
          />
          <Switch size={size} aria-invalid aria-label={`${size} invalid`} />
        </React.Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
