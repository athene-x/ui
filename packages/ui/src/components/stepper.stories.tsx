import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconTruck } from "@tabler/icons-react"
import { useState } from "react"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import { Direction } from "@athene-x/ui/components/direction"
import { Input } from "@athene-x/ui/components/input"
import { Item, ItemDescription, ItemTitle } from "@athene-x/ui/components/item"
import {
  Stepper,
  StepperContent,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPrevious,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@athene-x/ui/components/stepper"
import { TraceLine } from "@athene-x/ui/components/trace"

import {
  inDark,
  referencePlay,
  silenceWarnings,
  spyOnConsole,
  wait,
} from "../internal/story"

const meta = {
  title: "Components/Stepper",
  component: Stepper,
} satisfies Meta<typeof Stepper>

export default meta
type Story = StoryObj<typeof meta>

const checkout = ["Cart", "Shipping", "Payment"]

const box = (element: Element) => element.getBoundingClientRect()
const dataNames = (element: Element) =>
  element
    .getAttributeNames()
    .filter((name) => name.startsWith("data-"))
    // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
    .sort()
const slot = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`[data-slot=${name}]`)!

function Steps({ names }: { names: string[] }) {
  return (
    <StepperList aria-label="Checkout">
      {names.map((name, step) => (
        <StepperItem key={name} step={step}>
          <StepperIndicator />
          <StepperTrigger>{name}</StepperTrigger>
          {step < names.length - 1 && <StepperSeparator />}
        </StepperItem>
      ))}
    </StepperList>
  )
}

export const Optional: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      <Stepper defaultValue={3} className="w-[40rem]">
        <StepperList aria-label="Add customer">
          {["Contact", "Company", "Documents", "Review"].map(
            (name, step, all) => (
              <StepperItem key={name} step={step} optional={step === 2}>
                <StepperIndicator />
                <StepperTrigger>{name}</StepperTrigger>
                {step === 2 && (
                  <StepperDescription>ID card or contract</StepperDescription>
                )}
                {step < all.length - 1 && <StepperSeparator />}
              </StepperItem>
            )
          )}
        </StepperList>
      </Stepper>
      <Stepper
        orientation="vertical"
        optionalLabel="ไม่บังคับ"
        completeLabel="เสร็จแล้ว"
        className="w-72"
      >
        <StepperList aria-label="เพิ่มลูกค้า">
          <StepperItem step={0}>
            <StepperIndicator />
            <StepperTitle>ผู้ติดต่อ</StepperTitle>
            <StepperSeparator />
          </StepperItem>
          <StepperItem step={1} optional>
            <StepperIndicator />
            <StepperTitle>เอกสารแนบ</StepperTitle>
          </StepperItem>
        </StepperList>
      </Stepper>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const documents = canvas.getByRole("button", {
      name: "Documents Optional, Completed",
    })
    const item = documents.closest("li")!
    await expect(item).toHaveAttribute("data-optional")
    await expect(item).toHaveAttribute("data-step-status", "complete")
    await expect(item).not.toHaveAttribute("data-status")
    const label = slot(item, "stepper-optional")
    await expect(label).toBeVisible()
    await expect(label).toHaveAttribute("aria-hidden", "true")
    await expect(getComputedStyle(label).fontSize).toBe("12px")
    const description = canvas.getByText("ID card or contract")
    await expect(box(label).top).toBeGreaterThanOrEqual(
      box(description).bottom - 1
    )
    await expect(
      canvas.getByRole("button", { name: "Contact Completed" })
    ).toBeEnabled()
    await expect(canvas.getAllByText("Optional")).toHaveLength(1)

    const thai = canvas.getByText("เอกสารแนบ")
    await expect(thai).toHaveTextContent("เอกสารแนบ ไม่บังคับ")
    const thaiLabel = slot(thai.closest("li")!, "stepper-optional")
    await expect(thaiLabel).toHaveTextContent("ไม่บังคับ")
    await expect(box(thaiLabel).left).toBe(box(thai).left)
  }),
}

export const ClickTarget: Story = {
  render: () => (
    <Stepper defaultValue={2} className="w-[36rem]">
      <StepperList aria-label="Checkout">
        {checkout.map((name, step) => (
          <StepperItem key={name} step={step}>
            <StepperIndicator />
            <StepperTrigger>{name}</StepperTrigger>
            <StepperDescription>Step details</StepperDescription>
            {step < checkout.length - 1 && <StepperSeparator />}
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const item = canvas.getAllByRole("listitem")[0]!
    const trigger = item.querySelector("[data-slot=stepper-trigger]")
    const hit = (selector: string) => {
      const target = box(item.querySelector(selector)!)
      return document.elementFromPoint(
        target.left + target.width / 2,
        target.top + target.height / 2
      )
    }
    await expect(hit("[data-slot=stepper-indicator]")).toBe(trigger)
    await expect(hit("[data-slot=stepper-description]")).toBe(trigger)
    await expect(hit("[data-slot=stepper-separator]")).not.toBe(trigger)
  }),
}

export const StatusFlow: Story = {
  render: () => (
    <Card className="w-[36rem]">
      <CardHeader>
        <CardTitle>Purchase request PR-1042</CardTitle>
      </CardHeader>
      <CardContent>
        <Stepper value={2}>
          <StepperList aria-label="Approval">
            {[
              ["Submitted", "12 Nov, 09:14"],
              ["Reviewed", "13 Nov, 15:02"],
              ["Approved", "Waiting for finance"],
              ["Ordered", ""],
            ].map(([name, note], step, all) => (
              <StepperItem key={name} step={step}>
                <StepperIndicator />
                <StepperTitle>{name}</StepperTitle>
                {note && <StepperDescription>{note}</StepperDescription>}
                {step < all.length - 1 && <StepperSeparator />}
              </StepperItem>
            ))}
          </StepperList>
        </Stepper>
      </CardContent>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.queryAllByRole("button")).toHaveLength(0)
    await expect(canvas.getByRole("list", { name: "Approval" })).toBeVisible()
    await expect(canvas.getAllByRole("listitem")).toHaveLength(4)
    const approved = canvas.getByText("Approved")
    await expect(approved).toHaveAttribute("aria-current", "step")
    await expect(canvas.getByText("Submitted")).toHaveTextContent(
      "Submitted Completed"
    )
    const ordered = canvas.getByText("Ordered")
    await expect(getComputedStyle(ordered).color).not.toBe(
      getComputedStyle(approved).color
    )
    await expect(canvas.getByText("Waiting for finance")).toBeVisible()
  }),
}

export const Vertical: Story = {
  globals: { theme: "dark" },
  render: () => (
    <Stepper orientation="vertical" defaultValue={1} className="w-72">
      <StepperList aria-label="Onboarding">
        {[
          ["Create account", "Email and password"],
          ["Verify identity", "Upload an ID card or passport"],
          ["Choose a plan", "You can change it later"],
        ].map(([name, note], step, all) => (
          <StepperItem key={name} step={step}>
            <StepperIndicator />
            <StepperTrigger>{name}</StepperTrigger>
            <StepperDescription>{note}</StepperDescription>
            {step < all.length - 1 && <StepperSeparator />}
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const items = canvas.getAllByRole("listitem")
    const [first, second] = items.map((item) => box(item))
    await expect(second!.top).toBeGreaterThanOrEqual(first!.bottom)
    const dot = box(slot(items[0]!, "stepper-indicator"))
    const line = box(slot(items[0]!, "stepper-separator"))
    await expect(line.width).toBe(1)
    await expect(line.left + line.width / 2).toBeCloseTo(
      dot.left + dot.width / 2,
      0
    )
    await expect(line.top).toBeGreaterThan(dot.bottom)
    await expect(line.height).toBeGreaterThan(16)
    const description = canvas.getByText("Upload an ID card or passport")
    await expect(box(description).left).toBeGreaterThan(dot.right)
    await expect(
      canvas.getByRole("button", { name: "Verify identity" })
    ).toHaveAttribute("aria-current", "step")
  }),
}

export const Sizes: Story = {
  render: () => (
    <div className="flex w-[36rem] flex-col gap-8">
      <Stepper>
        <Steps names={checkout} />
      </Stepper>
      <Stepper size="sm">
        <Steps names={checkout} />
      </Stepper>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [large, small] = canvas
      .getAllByRole("list")
      .map((list) => slot(list, "stepper-indicator"))
    await expect(box(large!).width).toBe(32)
    await expect(box(small!).width).toBe(24)
    await expect(getComputedStyle(small!).fontSize).toBe("12px")
    const [, smallCart] = canvas.getAllByRole("button", { name: "Cart" })
    await expect(getComputedStyle(smallCart!).fontSize).toBe("14px")
  }),
}

export const CustomIcon: Story = {
  render: () => (
    <Stepper defaultValue={0} className="w-[36rem]">
      <StepperList aria-label="Delivery">
        <StepperItem step={0}>
          <StepperIndicator>
            <IconTruck />
          </StepperIndicator>
          <StepperTitle>Out for delivery</StepperTitle>
        </StepperItem>
      </StepperList>
    </Stepper>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const indicator = slot(canvas.getByRole("listitem"), "stepper-indicator")
    await expect(indicator).toHaveAttribute("aria-hidden", "true")
    const icon = indicator.querySelector("svg")!
    await expect(box(icon).width).toBe(16)
    await expect(indicator).not.toHaveTextContent("1")
  }),
}

const thaiSteps = [
  "ข้อมูลผู้ติดต่อหลักของบริษัท",
  "ที่อยู่สำหรับออกใบกำกับภาษี",
  "เอกสารแนบและสัญญาบริการ",
  "ตรวจสอบและยืนยันข้อมูล",
]

export const Narrow: Story = {
  render: () => (
    <div className="w-80 border border-dashed p-2">
      <Stepper defaultValue={1} completeLabel="เสร็จแล้ว">
        <StepperList aria-label="เพิ่มลูกค้า">
          {thaiSteps.map((name, step) => (
            <StepperItem key={name} step={step}>
              <StepperIndicator />
              <StepperTrigger>{name}</StepperTrigger>
              <StepperDescription>ขั้นตอนที่ {step + 1}</StepperDescription>
              {step < thaiSteps.length - 1 && <StepperSeparator />}
            </StepperItem>
          ))}
        </StepperList>
      </Stepper>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const list = canvas.getByRole("list")
    await expect(list.scrollWidth).toBe(list.clientWidth)
    await expect(box(list).width).toBeLessThanOrEqual(304)
    const done = canvas.getByRole("button", {
      name: `${thaiSteps[0]} เสร็จแล้ว`,
    })
    // Only the words are hidden: the button stays in the layout, and its
    // ::before is the step's click target and focus ring.
    await expect(getComputedStyle(done).position).not.toBe("absolute")
    await expect(getComputedStyle(done.firstElementChild!).position).toBe(
      "absolute"
    )
    const indicator = slot(done.closest("li")!, "stepper-indicator")
    const at = box(indicator)
    await expect(
      document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2)
    ).toBe(done)
    await expect(getComputedStyle(done, "::before").boxShadow).toBe("none")
    await userEvent.tab()
    await expect(done).toHaveFocus()
    await expect(done.matches(":focus-visible")).toBe(true)
    await expect(getComputedStyle(done, "::before").boxShadow).not.toBe("none")
    done.blur()
    const current = canvas.getByRole("button", { name: thaiSteps[1] })
    await expect(getComputedStyle(current).position).not.toBe("absolute")
    await expect(box(current).width).toBeGreaterThan(40)
    await expect(getComputedStyle(canvas.getByText("ขั้นตอนที่ 2")).position).toBe(
      "absolute"
    )
    const upcoming = canvas.getByRole("button", { name: thaiSteps[3] })
    await expect(upcoming).toBeDisabled()
  }),
}

const longFlow = ["ข้อมูลผู้ติดต่อ", "บริษัท", "ที่อยู่", "เอกสาร", "สัญญา", "ยืนยัน"]

function LongFlow() {
  return (
    <Stepper
      defaultValue={2}
      completeLabel="เสร็จแล้ว"
      stepLabel={(current, total) => `ขั้นตอน ${current} จาก ${total}`}
    >
      <StepperList aria-label="เพิ่มลูกค้า">
        {longFlow.map((name, step) => (
          <StepperItem key={name} step={step}>
            <StepperIndicator />
            <StepperTrigger>{name}</StepperTrigger>
            {step < longFlow.length - 1 && <StepperSeparator />}
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  )
}

export const ManySteps: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      <div className="w-80 border border-dashed p-2">
        <LongFlow />
      </div>
      <div className="w-[48rem]">
        <LongFlow />
      </div>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [narrow, wide] = canvas.getAllByRole("list")
    await expect(narrow).toHaveAttribute("data-many")
    const container = narrow!.closest(".border-dashed")!
    await expect(container.scrollWidth).toBe(container.clientWidth)
    const items = narrow!.querySelectorAll("li")
    await expect(items).toHaveLength(6)
    // Taken out of the page, and so of the tab order: a step that only
    // clipped itself would leave an invisible tab stop.
    await expect(getComputedStyle(items[0]!).display).toBe("none")
    await expect(getComputedStyle(items[5]!).display).toBe("none")
    await expect(
      canvas.queryByRole("button", { name: longFlow[0]! })
    ).toBeNull()
    const current = items[2]!
    await expect(getComputedStyle(current).display).not.toBe("none")
    const count = slot(current, "stepper-count")
    await expect(count).toBeVisible()
    await expect(count).toHaveTextContent("ขั้นตอน 3 จาก 6")
    // Read, not hidden: the other steps are out of the page, and this is
    // the only place that says where the current one is.
    await expect(count).not.toHaveAttribute("aria-hidden")
    await expect(
      getComputedStyle(slot(current, "stepper-separator")).display
    ).toBe("none")
    await expect(box(count).right).toBeLessThanOrEqual(box(narrow!).right)

    await expect(slot(wide!, "stepper-count")).not.toBeVisible()
    for (const item of wide!.querySelectorAll("li")) {
      await expect(getComputedStyle(item).display).not.toBe("none")
    }
    await expect(box(wide!.lastElementChild!).right).toBeLessThanOrEqual(
      box(wide!).right
    )
  }),
}

export const RightToLeft: Story = {
  render: () => (
    <Direction direction="rtl" className="flex w-[36rem] flex-col gap-8">
      <Stepper defaultValue={1}>
        <StepperList aria-label="الدفع">
          {["السلة", "الشحن", "الدفع"].map((name, step, all) => (
            <StepperItem key={name} step={step}>
              <StepperIndicator />
              <StepperTrigger>{name}</StepperTrigger>
              {step < all.length - 1 && <StepperSeparator />}
            </StepperItem>
          ))}
        </StepperList>
      </Stepper>
      <Stepper orientation="vertical" defaultValue={1}>
        <StepperList aria-label="التسجيل">
          {["الحساب", "الهوية"].map((name, step, all) => (
            <StepperItem key={name} step={step}>
              <StepperIndicator />
              <StepperTrigger>{name}</StepperTrigger>
              {step < all.length - 1 && <StepperSeparator />}
            </StepperItem>
          ))}
        </StepperList>
      </Stepper>
    </Direction>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const row = canvas.getByRole("list", { name: "الدفع" })
    const [first, second] = row.querySelectorAll("li")
    await expect(box(first!).left).toBeGreaterThan(box(second!).left)
    // The indicator starts each step on the right, the title after it, and
    // the line runs on to the next step, to the left.
    const indicator = box(slot(first!, "stepper-indicator"))
    const title = box(slot(first!, "stepper-trigger"))
    const line = box(slot(first!, "stepper-separator"))
    await expect(indicator.left).toBeGreaterThanOrEqual(title.right)
    await expect(line.right).toBeLessThanOrEqual(title.left)

    // In a column, the line runs down the middle of the indicator, on the
    // right.
    const column = canvas.getByRole("list", { name: "التسجيل" })
    const step = column.querySelector("li")!
    const separator = slot(step, "stepper-separator")
    await expect(parseFloat(getComputedStyle(separator).right)).toBeCloseTo(
      32 / 2 - 0.5,
      1
    )
    const dot = box(slot(step, "stepper-indicator"))
    const rail = box(separator)
    await expect(rail.left + rail.width / 2).toBeCloseTo(
      dot.left + dot.width / 2,
      0
    )
    await expect(dot.right).toBeCloseTo(box(step).right, 0)
  }),
}

export const KeyboardFocus: Story = {
  render: () => (
    <Stepper defaultValue={2} className="w-[36rem]">
      <Steps names={checkout} />
    </Stepper>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.tab()
    const cart = canvas.getByRole("button", { name: "Cart Completed" })
    await expect(cart).toHaveFocus()
    const ring = getComputedStyle(cart, "::before")
    await expect(ring.boxShadow).not.toBe("none")
    await expect(ring.position).toBe("absolute")
    await userEvent.keyboard("{Enter}")
    await expect(cart).toHaveAttribute("aria-current", "step")
    await expect(cart).toHaveFocus()
  }),
}

export const Misuse: Story = {
  beforeEach: silenceWarnings,
  render: () => (
    <Stepper value={-1}>
      <StepperList>
        <StepperItem step={0}>
          <StepperIndicator />
          <StepperTitle>Only step</StepperTitle>
        </StepperItem>
      </StepperList>
    </Stepper>
  ),
  play: referencePlay<Story["play"]>(async () => {
    await waitFor(() => expect(console.warn).toHaveBeenCalledTimes(2))
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("Stepper: `value` must be a whole number")
    )
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("StepperList: add an `aria-label`")
    )
  }),
}

export const Wizard: Story = {
  beforeEach: spyOnConsole,
  render: () => (
    <Stepper className="w-[36rem]">
      {/* The colour a finished step's indicator is filled with. */}
      <span data-testid="primary" className="size-1 bg-primary" />
      <Steps names={checkout} />
      {checkout.map((name, step) => (
        <StepperContent key={name} step={step} className="flex flex-col gap-3">
          <p>{name} details</p>
          <Input aria-label={`${name} note`} />
          <div className="flex gap-2">
            <StepperPrevious />
            {step < checkout.length - 1 && <StepperNext />}
          </div>
        </StepperContent>
      ))}
    </Stepper>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const cart = canvas.getByRole("button", { name: "Cart" })
    const shipping = canvas.getByRole("button", { name: "Shipping" })
    const indicator = slot(cart.closest("li")!, "stepper-indicator")
    await expect(box(indicator).height).toBe(32)
    await expect(getComputedStyle(cart).fontSize).toBe("14px")
    await expect(cart).toHaveAttribute("aria-current", "step")
    // The same indicator while it is the current step, to compare with.
    const currentFill = getComputedStyle(indicator).backgroundColor
    const primary = getComputedStyle(
      canvas.getByTestId("primary")
    ).backgroundColor
    await expect(currentFill).not.toBe(primary)
    await expect(shipping).toBeDisabled()
    await expect(canvas.getAllByRole("group")).toHaveLength(1)
    await expect(canvas.getAllByRole("group")[0]).toHaveAttribute(
      "data-step",
      "0"
    )
    await expect(canvas.getByRole("button", { name: "Back" })).toBeDisabled()

    await userEvent.type(
      canvas.getByRole("textbox", { name: "Cart note" }),
      "Gift"
    )
    await userEvent.click(canvas.getByRole("button", { name: "Next" }))
    const panel = canvas.getByRole("group", { name: "Shipping" })
    await waitFor(() => expect(panel).toHaveFocus())
    await expect(panel).toHaveTextContent("Shipping details")
    await expect(shipping).toHaveAttribute("aria-current", "step")
    await expect(
      canvas.getByRole("button", { name: "Cart Completed" })
    ).toBeEnabled()
    await expect(indicator.querySelector("svg")).not.toBeNull()
    await waitFor(() =>
      expect(getComputedStyle(indicator).backgroundColor).toBe(primary)
    )
    const separator = slot(cart.closest("li")!, "stepper-separator")
    await waitFor(() =>
      expect(getComputedStyle(separator).backgroundColor).toBe(
        getComputedStyle(indicator).backgroundColor
      )
    )
    await expect(canvas.getByRole("button", { name: "Payment" })).toBeDisabled()

    await userEvent.click(
      slot(canvas.getByRole("group", { name: "Shipping" }), "stepper-previous")
    )
    await expect(canvas.getByRole("group", { name: "Cart" })).toBeVisible()
    await expect(
      canvas.getByRole("textbox", { name: "Cart note" })
    ).toHaveValue("Gift")
    await expect(shipping).toBeEnabled()
    await expect(shipping.closest("li")).toHaveAttribute(
      "data-step-status",
      "upcoming"
    )
    await expect(canvas.getByRole("button", { name: "Payment" })).toBeDisabled()
    await userEvent.click(shipping)
    await expect(canvas.getByRole("group", { name: "Shipping" })).toBeVisible()
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  }),
}

export const Controlled: Story = {
  beforeEach: spyOnConsole,
  args: { onValueChange: fn() },
  render: function ControlledStepper(args) {
    const [step, setStep] = useState(0)
    const [name, setName] = useState("")
    const [error, setError] = useState(false)
    return (
      <Stepper
        {...args}
        value={step}
        onValueChange={(value) => {
          setStep(value)
          args.onValueChange?.(value)
        }}
        className="w-[36rem]"
      >
        {/* The colour of a step with an error. */}
        <span data-testid="destructive" className="size-1 bg-destructive" />
        <StepperList aria-label="Add customer">
          <StepperItem step={0} error={error}>
            <StepperIndicator />
            <StepperTrigger>Contact</StepperTrigger>
            <StepperDescription>Name and email</StepperDescription>
            <StepperSeparator />
          </StepperItem>
          <StepperItem step={1}>
            <StepperIndicator />
            <StepperTrigger>Company</StepperTrigger>
            <StepperDescription>Billing details</StepperDescription>
          </StepperItem>
        </StepperList>
        <StepperContent step={0} className="flex flex-col gap-3">
          <Input
            aria-label="Name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Button
            className="self-start"
            onClick={() => {
              setError(!name)
              if (name) setStep(1)
            }}
          >
            Continue
          </Button>
        </StepperContent>
        <StepperContent step={1}>Company form</StepperContent>
      </Stepper>
    )
  },
  play: referencePlay<Story["play"]>(async ({ args, canvas }) => {
    // The same indicator before it has an error, to compare with.
    const before = getComputedStyle(
      slot(
        canvas.getByRole("button", { name: "Contact" }).closest("li")!,
        "stepper-indicator"
      )
    ).backgroundColor
    const destructive = getComputedStyle(
      canvas.getByTestId("destructive")
    ).backgroundColor
    await expect(before).not.toBe(destructive)
    await userEvent.click(canvas.getByRole("button", { name: "Continue" }))
    const contact = canvas.getByRole("button", {
      name: "Contact Needs attention",
    })
    const item = contact.closest("li")!
    await expect(item).toHaveAttribute("data-error")
    const indicator = slot(item, "stepper-indicator")
    await waitFor(() =>
      expect(getComputedStyle(indicator).backgroundColor).toBe(destructive)
    )
    await expect(canvas.getByRole("button", { name: "Company" })).toBeDisabled()

    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), "Jane")
    await userEvent.click(canvas.getByRole("button", { name: "Continue" }))
    await expect(item).not.toHaveAttribute("data-error")
    await waitFor(() =>
      expect(canvas.getByRole("group", { name: "Company" })).toHaveFocus()
    )
    // The parent moved the step itself, so it is not reported as a choice.
    await expect(args.onValueChange).not.toHaveBeenCalled()

    await userEvent.click(
      canvas.getByRole("button", { name: "Contact Completed" })
    )
    await expect(args.onValueChange).toHaveBeenCalledWith(0)
    await expect(canvas.getByRole("textbox", { name: "Name" })).toHaveValue(
      "Jane"
    )
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  }),
}

export const NonLinear: Story = {
  render: () => (
    <Stepper linear={false} className="w-[36rem]">
      <StepperList aria-label="Profile">
        {["Account", "Notifications", "Privacy"].map((name, step, all) => (
          <StepperItem
            key={name}
            step={step}
            disabled={step === 1}
            completed={step === 2}
          >
            <StepperIndicator />
            <StepperTrigger>{name}</StepperTrigger>
            {step < all.length - 1 && <StepperSeparator />}
          </StepperItem>
        ))}
      </StepperList>
      <StepperContent step={0}>Account settings</StepperContent>
      <StepperContent step={1}>Notification settings</StepperContent>
      <StepperContent step={2}>Privacy settings</StepperContent>
    </Stepper>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const notifications = canvas.getByRole("button", { name: "Notifications" })
    await expect(notifications).toBeDisabled()
    await expect(getComputedStyle(notifications).opacity).toBe("0.5")
    const privacy = canvas.getByRole("button", { name: "Privacy Completed" })
    await expect(
      privacy.closest("li")!.querySelector("[data-slot=stepper-indicator] svg")
    ).not.toBeNull()
    await userEvent.click(privacy)
    await expect(canvas.getByRole("group", { name: "Privacy" })).toBeVisible()
    await expect(privacy).toHaveAccessibleName("Privacy")
    const account = canvas.getByRole("button", { name: "Account" })
    await expect(account.closest("li")).toHaveAttribute(
      "data-step-status",
      "upcoming"
    )
    await userEvent.click(account)
    await expect(privacy).toHaveAccessibleName("Privacy Completed")
  }),
}

// The panel is named by the step's title through an id of ours, so an `id` a
// caller puts on the trigger or the title must not replace it.
export const CallerIdKeepsPanelName: Story = {
  render: () => (
    <Stepper linear={false} className="w-[36rem]">
      <StepperList aria-label="Checkout">
        <StepperItem step={0}>
          <StepperIndicator />
          <StepperTrigger id="my-cart">Cart</StepperTrigger>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={1}>
          <StepperIndicator />
          <StepperTitle id="my-shipping">Shipping</StepperTitle>
        </StepperItem>
      </StepperList>
      <StepperContent step={0}>Cart items</StepperContent>
      <StepperContent step={1}>Shipping form</StepperContent>
    </Stepper>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole("button", { name: "Cart" })
    const panel = canvas.getByRole("group", { name: "Cart" })
    await expect(trigger.id).not.toBe("my-cart")
    await expect(panel).toHaveAttribute("aria-labelledby", trigger.id)
    const title = canvas.getByText("Shipping", {
      selector: "[data-slot=stepper-title]",
    })
    await expect(title.id).not.toBe("my-shipping")
    await expect(
      canvasElement.querySelector("[data-slot=stepper-content][data-step='1']")
    ).toHaveAttribute("aria-labelledby", title.id)
  }),
}

export const UnmountHidden: Story = {
  render: () => (
    <Stepper linear={false} className="w-[36rem]">
      <Steps names={checkout} />
      <StepperContent step={0}>Cart items</StepperContent>
      <StepperContent step={1} keepMounted={false}>
        Shipping form
      </StepperContent>
    </Stepper>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.queryByText("Shipping form")).toBeNull()
    // Positive control: a panel that keeps its default stays in the page,
    // though hidden.
    await expect(canvas.getByText("Cart items")).toBeVisible()
    // Mounting on a step change from inside still takes focus to the panel.
    await userEvent.click(canvas.getByRole("button", { name: "Shipping" }))
    const panel = await canvas.findByRole("group", { name: "Shipping" })
    await waitFor(() => expect(panel).toHaveFocus())
    await expect(canvas.getByText("Shipping form")).toBeVisible()
    await expect(canvas.queryByText("Cart items")).not.toBeVisible()
  }),
}

export const Validation: Story = {
  beforeEach: spyOnConsole,
  args: { onValueChange: fn() },
  render: function Example(args) {
    const [name, setName] = useState("")
    return (
      <Stepper className="w-[36rem]" onValueChange={args.onValueChange}>
        <StepperList aria-label="Add customer">
          <StepperItem step={0}>
            <StepperIndicator />
            <StepperTrigger>Details</StepperTrigger>
            <StepperSeparator />
          </StepperItem>
          <StepperItem step={1}>
            <StepperIndicator />
            <StepperTrigger onClick={(event) => event.preventDefault()}>
              Review
            </StepperTrigger>
          </StepperItem>
        </StepperList>
        <StepperContent step={0} className="flex flex-col gap-3">
          <Input
            aria-label="Customer name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <StepperNext
            nextLabel="Continue"
            className="self-start"
            onClick={(event) => {
              if (!name) event.preventDefault()
            }}
          />
        </StepperContent>
        <StepperContent step={1} className="flex gap-2">
          <StepperPrevious previousLabel="Edit details" />
          <StepperNext />
        </StepperContent>
      </Stepper>
    )
  },
  play: referencePlay<Story["play"]>(async ({ args, canvas }) => {
    const next = canvas.getByRole("button", { name: "Continue" })
    await expect(next).toHaveAttribute("data-slot", "stepper-next")
    // preventDefault() in onClick keeps people on the step.
    await userEvent.click(next)
    await expect(canvas.getByRole("group", { name: "Details" })).toBeVisible()
    await expect(args.onValueChange).not.toHaveBeenCalled()

    await userEvent.type(
      canvas.getByRole("textbox", { name: "Customer name" }),
      "Acme"
    )
    await userEvent.click(next)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(1)
    await waitFor(() =>
      expect(canvas.getByRole("group", { name: "Review" })).toHaveFocus()
    )
    // Nothing comes after the last step.
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled()

    const previous = canvas.getByRole("button", { name: "Edit details" })
    await expect(previous).toHaveAttribute("data-slot", "stepper-previous")
    await userEvent.click(previous)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(0)
    await expect(
      canvas.getByRole("textbox", { name: "Customer name" })
    ).toHaveValue("Acme")

    // The step was reached, so its trigger is enabled, but its own onClick
    // can still veto the move.
    const review = canvas.getByRole("button", { name: "Review" })
    await expect(review).toBeEnabled()
    await userEvent.click(review)
    await expect(canvas.getByRole("group", { name: "Details" })).toBeVisible()
    await expect(args.onValueChange).toHaveBeenCalledTimes(2)
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  }),
}

// Focus moves to a panel only when the step changes from inside the stepper
// (or focus is on <body>), never from outside it and never on first render.
export const FocusStaysOutside: Story = {
  render: function Example() {
    const [step, setStep] = useState(0)
    return (
      <div className="flex w-[36rem] flex-col gap-3">
        <Button onClick={() => setStep(1)}>Outside next</Button>
        <Input aria-label="Outside field" />
        <Stepper value={step} onValueChange={setStep}>
          <Steps names={checkout} />
          {checkout.map((name, index) => (
            <StepperContent key={name} step={index}>
              {name} details
              <StepperNext />
            </StepperContent>
          ))}
        </Stepper>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    // On first render, no panel takes focus.
    await expect(document.activeElement).toBe(document.body)
    for (const panel of canvas.getAllByRole("group")) {
      await expect(panel).not.toHaveFocus()
    }

    // The value changes from outside while an outside field holds focus.
    const field = canvas.getByRole("textbox", { name: "Outside field" })
    await userEvent.click(field)
    await expect(field).toHaveFocus()
    const outside = canvas.getByRole("button", { name: "Outside next" })
    // Click without moving focus off the field: a keyboard-free dispatch.
    outside.click()
    await waitFor(() =>
      expect(canvas.getByRole("group", { name: "Shipping" })).toBeVisible()
    )
    await wait(100)
    await expect(field).toHaveFocus()

    // Control: the same change from inside the stepper moves focus.
    await userEvent.click(canvas.getByRole("button", { name: "Next" }))
    await waitFor(() =>
      expect(canvas.getByRole("group", { name: "Payment" })).toHaveFocus()
    )
  }),
}

// A value past the last step shows no panel and raises no error, and there
// is nowhere to go next. A stepper in range beside it is the positive control.
export const OutOfRange: Story = {
  beforeEach: spyOnConsole,
  render: () => (
    <div className="flex w-[36rem] flex-col gap-8">
      {[1, 7].map((value) => (
        <Stepper key={value} value={value} onValueChange={() => {}}>
          <StepperList aria-label={`Checkout at ${value}`}>
            {checkout.map((name, step) => (
              <StepperItem key={name} step={step}>
                <StepperIndicator />
                <StepperTrigger>{name}</StepperTrigger>
                {step < checkout.length - 1 && <StepperSeparator />}
              </StepperItem>
            ))}
          </StepperList>
          {checkout.map((name, step) => (
            <StepperContent key={name} step={step}>
              {name} at {value}
              <StepperPrevious previousLabel={`Back from ${value}`} />
              <StepperNext nextLabel={`Next from ${value}`} />
            </StepperContent>
          ))}
        </Stepper>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const inRange = canvas.getByRole("list", { name: "Checkout at 1" })
    const lost = canvas.getByRole("list", { name: "Checkout at 7" })
    const rootOf = (list: HTMLElement) =>
      list.closest<HTMLElement>("[data-slot=stepper]")!

    // Control: in range, one panel shows and Next works.
    await expect(within(rootOf(inRange)).getAllByRole("group")).toHaveLength(1)
    await expect(
      within(rootOf(inRange)).getByRole("button", { name: "Next from 1" })
    ).toBeEnabled()

    // Out of range: panels stay in the page, hidden, and Next is disabled.
    const panels = rootOf(lost).querySelectorAll("[data-slot=stepper-content]")
    await expect(panels).toHaveLength(3)
    for (const panel of panels) await expect(panel).not.toBeVisible()
    await expect(within(rootOf(lost)).queryAllByRole("group")).toHaveLength(0)
    await expect(slot(rootOf(lost), "stepper-next")).toBeDisabled()
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  }),
}

// The size, orientation and state reach the parts through context, not
// through data attributes.
export const NoStateAttributes: Story = {
  render: () => (
    <Stepper
      size="sm"
      orientation="vertical"
      linear={false}
      defaultValue={1}
      className="w-72"
    >
      <StepperList aria-label="Profile">
        <StepperItem step={0} completed>
          <StepperIndicator />
          <StepperTrigger>Account</StepperTrigger>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={1} error>
          <StepperIndicator />
          <StepperTrigger>Notifications</StepperTrigger>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={2} disabled optional>
          <StepperIndicator />
          <StepperTrigger>Privacy</StepperTrigger>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={3}>
          <StepperIndicator />
          <StepperTrigger>Billing</StepperTrigger>
        </StepperItem>
      </StepperList>
    </Stepper>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>(
      "[data-slot=stepper]"
    )!
    await expect(dataNames(root)).toEqual(["data-slot"])
    const [account, notifications, privacy, billing] =
      canvas.getAllByRole("listitem")
    // `size` and `orientation` arrived: small indicators, one step per row.
    await expect(box(slot(account!, "stepper-indicator")).width).toBe(24)
    await expect(box(notifications!).top).toBeGreaterThanOrEqual(
      box(account!).bottom
    )
    await expect(dataNames(account!)).toEqual(["data-slot", "data-step-status"])
    await expect(account).toHaveAttribute("data-step-status", "complete")
    await expect(dataNames(notifications!)).toEqual([
      "data-error",
      "data-slot",
      "data-step-status",
    ])
    await expect(notifications).toHaveAttribute("data-step-status", "current")
    await expect(dataNames(privacy!)).toEqual([
      "data-optional",
      "data-slot",
      "data-step-status",
    ])
    await expect(privacy).toHaveAttribute("data-step-status", "upcoming")
    // `disabled` arrived without data-disabled: the trigger is disabled and
    // dimmed, and the next step's is neither.
    const disabled = canvas.getByRole("button", { name: "Privacy Optional" })
    await expect(disabled).toBeDisabled()
    await expect(getComputedStyle(disabled).opacity).toBe("0.5")
    const enabled = canvas.getByRole("button", { name: "Billing" })
    await expect(enabled).toBeEnabled()
    await expect(getComputedStyle(enabled).opacity).toBe("1")
    await expect(billing).toHaveAttribute("data-step-status", "upcoming")
    for (const part of root.querySelectorAll("[data-slot^=stepper-]")) {
      await expect(part).not.toHaveAttribute("data-orientation")
      await expect(part).not.toHaveAttribute("data-size")
      await expect(part).not.toHaveAttribute("data-disabled")
      await expect(part).not.toHaveAttribute("data-status")
    }
  }),
}

export const CustomElements: Story = {
  render: () => (
    <Stepper defaultValue={1} render={<section aria-label="Release" />}>
      <StepperList render={<ul aria-label="Release steps" className="w-96" />}>
        <StepperItem step={0}>
          <StepperIndicator />
          <StepperTitle render={<p />}>Build</StepperTitle>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={1}>
          <StepperIndicator />
          <StepperTitle render={<p />}>Ship</StepperTitle>
        </StepperItem>
      </StepperList>
    </Stepper>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const root = canvas.getByRole("region", { name: "Release" })
    await expect(root.tagName).toBe("SECTION")
    await expect(root).toHaveAttribute("data-slot", "stepper")
    const list = canvas.getByRole("list", { name: "Release steps" })
    await expect(list.tagName).toBe("UL")
    await expect(list).toHaveAttribute("data-slot", "stepper-list")
    await expect(box(list).width).toBe(384)
    const [done, title] = list.querySelectorAll("[data-slot=stepper-title]")
    await expect(title!.tagName).toBe("P")
    await expect(title).toHaveTextContent("Ship")
    await expect(title).toHaveAttribute("aria-current", "step")
    // The status text is still added to the element in `render`.
    await expect(done!.tagName).toBe("P")
    await expect(done).toHaveTextContent("Build Completed")
    await expect(done).not.toHaveAttribute("aria-current")
  }),
}

// Every value of every prop, for axe in every style. The indicators of the
// second list keep `aria-hidden={false}`, so that axe checks the contrast of
// their numbers; icons are not text, so IndicatorContrast measures those.
function Every({
  orientation,
  size,
  linear,
  exposed,
}: {
  orientation: "horizontal" | "vertical"
  size: "default" | "sm"
  linear: boolean
  exposed: boolean
}) {
  const indicator = exposed ? { "aria-hidden": false as const } : {}
  return (
    <Stepper
      orientation={orientation}
      size={size}
      linear={linear}
      defaultValue={2}
      completeLabel="Done"
      errorLabel="Fix this"
      optionalLabel="Can skip"
      stepLabel={(current, total) => `${current} / ${total}`}
      className={orientation === "horizontal" ? "w-[48rem]" : "w-72"}
    >
      <StepperList
        aria-label={`${orientation} ${size} ${linear ? "linear" : "free"}${exposed ? " read" : ""}`}
      >
        <StepperItem step={0} completed={linear ? undefined : true}>
          <StepperIndicator {...indicator} />
          <StepperTrigger>Complete</StepperTrigger>
          <StepperDescription>Finished</StepperDescription>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={1} error>
          <StepperIndicator {...indicator} />
          <StepperTrigger>Error</StepperTrigger>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={2} optional>
          <StepperIndicator {...indicator} />
          <StepperTrigger>Current</StepperTrigger>
          <StepperDescription>Now</StepperDescription>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={3} disabled>
          <StepperIndicator {...indicator} />
          <StepperTrigger>Disabled</StepperTrigger>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={4}>
          <StepperIndicator {...indicator}>
            <IconTruck />
          </StepperIndicator>
          <StepperTitle>Upcoming</StepperTitle>
          <StepperDescription>Later</StepperDescription>
        </StepperItem>
      </StepperList>
    </Stepper>
  )
}

export const Matrix: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      {(["horizontal", "vertical"] as const).map((orientation) =>
        (["default", "sm"] as const).map((size) =>
          [true, false].map((linear) =>
            [true, false].map((exposed) => (
              <Every
                key={`${orientation}-${size}-${linear}-${exposed}`}
                orientation={orientation}
                size={size}
                linear={linear}
                exposed={exposed}
              />
            ))
          )
        )
      )}
      {/* Panels and navigation: kept and unmounted, default and set texts. */}
      {[true, false].map((keepMounted) => (
        <Stepper key={String(keepMounted)} className="w-[36rem]">
          <StepperList
            aria-label={`Panels ${keepMounted ? "kept" : "dropped"}`}
          >
            <StepperItem step={0}>
              <StepperIndicator />
              <StepperTrigger>First</StepperTrigger>
              <StepperSeparator />
            </StepperItem>
            <StepperItem step={1}>
              <StepperIndicator />
              <StepperTrigger>Second</StepperTrigger>
            </StepperItem>
          </StepperList>
          <StepperContent step={0} keepMounted={keepMounted}>
            <StepperPrevious />
            <StepperNext />
          </StepperContent>
          <StepperContent step={1} keepMounted={keepMounted}>
            <StepperPrevious previousLabel="Go back" />
            <StepperNext nextLabel="Go on" />
          </StepperContent>
        </Stepper>
      ))}
      {/* Too narrow for every step: the current one and the count. */}
      <div className="w-80">
        <Every orientation="horizontal" size="default" linear exposed />
      </div>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

/** The sRGB channels (0 to 1) and alpha of a computed CSS colour. */
function channels(color: string): [number, number, number, number] {
  const canvas = document.createElement("canvas")
  canvas.width = 1
  canvas.height = 1
  const context = canvas.getContext("2d", { willReadFrequently: true })!
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
  return [r! / 255, g! / 255, b! / 255, a! / 255]
}

function luminance([r, g, b]: number[]): number {
  const linear = (c: number) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  return 0.2126 * linear(r!) + 0.7152 * linear(g!) + 0.0722 * linear(b!)
}

/** The contrast of `color` over `background`, both opaque or over the page. */
function contrast(color: string, background: string, page: string): number {
  const over = (top: string, under: number[]) => {
    const [r, g, b, a] = channels(top)
    return [r, g, b].map((c, i) => c * a + under[i]! * (1 - a))
  }
  const base = over(page, [1, 1, 1])
  const fill = over(background, base)
  const ink = over(color, fill)
  const [one, two] = [luminance(ink), luminance(fill)]
  return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05)
}

// Runs in every style, light here and dark below: the check and the alert
// icon of finished and error steps are drawn in the indicator's colour on its
// fill, at 3:1 or more (non-text contrast). The numbers are text, which axe
// checks in Matrix and MatrixDark.
export const IndicatorContrast: Story = {
  render: () => (
    <div className="flex w-[36rem] flex-col gap-4">
      {(["default", "sm"] as const).map((size) => (
        <Stepper key={size} size={size} defaultValue={2}>
          <StepperList aria-label={`Icons ${size}`}>
            <StepperItem step={0}>
              <StepperIndicator />
              <StepperTitle>Complete</StepperTitle>
              <StepperSeparator />
            </StepperItem>
            <StepperItem step={1} error>
              <StepperIndicator />
              <StepperTitle>Error done</StepperTitle>
              <StepperSeparator />
            </StepperItem>
            <StepperItem step={2} error>
              <StepperIndicator />
              <StepperTitle>Error current</StepperTitle>
              <StepperSeparator />
            </StepperItem>
            <StepperItem step={3} error>
              <StepperIndicator />
              <StepperTitle>Error upcoming</StepperTitle>
            </StepperItem>
          </StepperList>
        </Stepper>
      ))}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    // The story's page, from the preview's decorator.
    const page = getComputedStyle(
      canvasElement.querySelector<HTMLElement>(".bg-background")!
    ).backgroundColor
    const indicators = canvas
      .getAllByRole("listitem")
      .map((item) => slot(item, "stepper-indicator"))
    await expect(indicators).toHaveLength(8)
    for (const indicator of indicators) {
      const icon = indicator.querySelector("svg")!
      await expect(icon).not.toBeNull()
      const { backgroundColor } = getComputedStyle(indicator)
      const ratio = contrast(
        getComputedStyle(icon).color,
        backgroundColor,
        page
      )
      await expect(
        ratio,
        indicator.parentElement!.textContent!
      ).toBeGreaterThanOrEqual(3)
    }
  },
}

export const IndicatorContrastDark = inDark(IndicatorContrast)

// Runs in every style: the stepper's text is TraceLine's, its titles look like
// ItemTitle and its descriptions like ItemDescription.
export const StepperFollowsStyle: Story = {
  render: () => (
    <div className="grid w-80 gap-4">
      <Stepper orientation="vertical">
        <StepperList aria-label="Steps">
          <StepperItem step={0}>
            <StepperTitle>Stepper title</StepperTitle>
            <StepperDescription>Stepper description</StepperDescription>
          </StepperItem>
        </StepperList>
      </Stepper>
      <TraceLine>Trace line</TraceLine>
      <Item>
        <ItemTitle>Item title</ItemTitle>
        <ItemDescription>Item description</ItemDescription>
      </Item>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const root = getComputedStyle(
      canvasElement.querySelector("[data-slot=stepper]")!
    )
    const line = getComputedStyle(canvas.getByText("Trace line"))
    await expect(root.fontSize).toBe(line.fontSize)
    await expect(root.lineHeight).toBe(line.lineHeight)
    const title = getComputedStyle(canvas.getByText("Stepper title"))
    const itemTitle = getComputedStyle(canvas.getByText("Item title"))
    await expect(title.fontWeight).toBe(itemTitle.fontWeight)
    await expect(title.textTransform).toBe(itemTitle.textTransform)
    const description = getComputedStyle(
      canvas.getByText("Stepper description")
    )
    const itemDescription = getComputedStyle(
      canvas.getByText("Item description")
    )
    await expect(description.fontSize).toBe(itemDescription.fontSize)
    await expect(description.color).toBe(itemDescription.color)
    // The control: the title is not drawn in the description's colour.
    await expect(title.color).not.toBe(description.color)
  },
}

function ClassNameCase({
  name,
  orientation = "horizontal",
  own,
}: {
  name: string
  orientation?: "horizontal" | "vertical"
  own: {
    item?: string
    last?: string
    indicator?: string
    icon?: string
    title?: string
    description?: string
  }
}) {
  return (
    <Stepper orientation={orientation} className="w-[36rem]">
      <StepperList aria-label={name}>
        <StepperItem step={0} className={own.item}>
          <StepperIndicator className={own.indicator}>
            <IconTruck className={own.icon} />
          </StepperIndicator>
          <StepperTrigger>{name} first</StepperTrigger>
          <StepperDescription className={own.description}>
            {name} description
          </StepperDescription>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={1} className={own.last}>
          <StepperIndicator />
          <StepperTitle className={own.title}>{name} last</StepperTitle>
        </StepperItem>
      </StepperList>
    </Stepper>
  )
}

const OWN = {
  item: "flex-none",
  last: "flex-auto grid-cols-[auto_minmax(0,1fr)_auto]",
  indicator: "pointer-events-auto size-10",
  icon: "size-5",
  title: "font-light",
  description: "text-lg text-foreground",
}

// Runs in every style: a caller's class wins over our rules and over the
// classes a part takes from the root or a variant. Each case has a sibling
// without the class, to show that there is something to win over.
export const StepperClassNameWins: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <ClassNameCase name="plain" own={{}} />
      <ClassNameCase name="own" own={OWN} />
      <ClassNameCase name="plain column" orientation="vertical" own={{}} />
      <ClassNameCase
        name="own column"
        orientation="vertical"
        own={{ item: "pb-1" }}
      />
      {["", "text-lg"].map((className) => (
        <Stepper key={className} className={className}>
          <StepperList aria-label={className || "plain text"}>
            <StepperItem step={0}>
              <StepperTitle>Text</StepperTitle>
            </StepperItem>
          </StepperList>
        </Stepper>
      ))}
      {/* Narrow: a step's look there takes the same variant. */}
      <div className="w-80">
        <Stepper defaultValue={2}>
          <StepperList aria-label="narrow">
            {["@max-md/stepper-list:not-sr-only", ""].map((className, step) => (
              <StepperItem key={step} step={step}>
                <StepperIndicator />
                <StepperTitle className={className}>Narrow {step}</StepperTitle>
                <StepperSeparator />
              </StepperItem>
            ))}
            <StepperItem step={2}>
              <StepperIndicator />
              <StepperTitle>Narrow 2</StepperTitle>
            </StepperItem>
          </StepperList>
        </Stepper>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const parts = (name: string) => {
      const [first, last] = canvas
        .getByRole("list", { name })
        .querySelectorAll("li")
      const indicator = slot(first!, "stepper-indicator")
      return {
        first: getComputedStyle(first!),
        last: getComputedStyle(last!),
        indicator: getComputedStyle(indicator),
        width: box(indicator).width,
        icon: box(indicator.querySelector("svg")!).width,
        title: getComputedStyle(slot(last!, "stepper-title")),
        trigger: getComputedStyle(slot(first!, "stepper-trigger")),
        description: getComputedStyle(slot(first!, "stepper-description")),
      }
    }
    const base = parts("plain")
    const own = parts("own")
    await expect(base.first.flexGrow).toBe("1")
    await expect(own.first.flexGrow).toBe("0")
    await expect(base.indicator.pointerEvents).toBe("none")
    await expect(own.indicator.pointerEvents).toBe("auto")
    await expect(base.last.flexGrow).toBe("0")
    await expect(own.last.flexGrow).toBe("1")
    await expect(base.last.gridTemplateColumns.split(" ")).toHaveLength(2)
    await expect(own.last.gridTemplateColumns.split(" ")).toHaveLength(3)
    await expect([base.width, own.width]).toEqual([32, 40])
    await expect([base.icon, own.icon]).toEqual([16, 20])
    await expect(own.title.fontWeight).toBe("300")
    await expect(base.title.fontWeight).not.toBe("300")
    await expect(own.description.fontSize).toBe("18px")
    await expect(base.description.fontSize).not.toBe("18px")
    await expect(own.description.color).toBe(own.trigger.color)
    await expect(base.description.color).not.toBe(base.trigger.color)

    const column = (name: string) =>
      getComputedStyle(canvas.getByRole("list", { name }).querySelector("li")!)
        .paddingBottom
    await expect(column("plain column")).toBe("24px")
    await expect(column("own column")).toBe("4px")

    const text = (name: string) =>
      getComputedStyle(
        canvas.getByRole("list", { name }).closest("[data-slot=stepper]")!
      ).fontSize
    await expect(text("text-lg")).toBe("18px")
    await expect(text("plain text")).not.toBe("18px")

    const [shown, hidden] = canvas
      .getByRole("list", { name: "narrow" })
      .querySelectorAll("[data-slot=stepper-title]")
    await expect(getComputedStyle(shown!).position).not.toBe("absolute")
    await expect(getComputedStyle(hidden!).position).toBe("absolute")
  },
}
