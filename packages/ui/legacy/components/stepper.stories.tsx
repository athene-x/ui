import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconTruck } from "@tabler/icons-react"
import { useState } from "react"
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import { Direction } from "@athene-x/ui/components/direction"
import { Input } from "@athene-x/ui/components/input"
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

const meta = {
  title: "Components/Stepper",
  component: Stepper,
} satisfies Meta<typeof Stepper>

export default meta
type Story = StoryObj<typeof meta>

const checkout = ["Cart", "Shipping", "Payment"]

function spyConsole() {
  const warn = spyOn(console, "warn")
  const error = spyOn(console, "error")
  return () => {
    warn.mockRestore()
    error.mockRestore()
  }
}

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

export const Wizard: Story = {
  beforeEach: spyConsole,
  render: () => (
    <Stepper className="w-[36rem]">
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
  play: async ({ canvas }) => {
    const cart = canvas.getByRole("button", { name: "Cart" })
    const shipping = canvas.getByRole("button", { name: "Shipping" })
    const indicator = cart.parentElement!.querySelector<HTMLElement>(
      "[data-slot=stepper-indicator]"
    )!
    await expect(indicator.getBoundingClientRect().height).toBe(32)
    await expect(getComputedStyle(cart).fontSize).toBe("14px")
    await expect(cart).toHaveAttribute("aria-current", "step")
    await expect(shipping).toBeDisabled()
    await expect(canvas.getAllByRole("group")).toHaveLength(1)
    await expect(canvas.getByRole("button", { name: "Back" })).toBeDisabled()

    await userEvent.type(
      canvas.getByRole("textbox", { name: "Cart note" }),
      "Gift"
    )
    await userEvent.click(canvas.getByRole("button", { name: "Next" }))
    const panel = canvas.getByRole("group", { name: "Shipping" })
    await expect(panel).toHaveFocus()
    await expect(panel).toHaveTextContent("Shipping details")
    await expect(shipping).toHaveAttribute("aria-current", "step")
    await expect(
      canvas.getByRole("button", { name: "Cart Completed" })
    ).toBeEnabled()
    await expect(indicator.querySelector("svg")).not.toBeNull()
    await expect(getComputedStyle(indicator).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    )
    const separator = cart.parentElement!.querySelector<HTMLElement>(
      "[data-slot=stepper-separator]"
    )!
    await waitFor(() =>
      expect(getComputedStyle(separator).backgroundColor).toBe(
        getComputedStyle(indicator).backgroundColor
      )
    )
    await expect(canvas.getByRole("button", { name: "Payment" })).toBeDisabled()

    await userEvent.click(
      canvas
        .getByRole("group", { name: "Shipping" })
        .querySelector("[data-slot=stepper-previous]")!
    )
    await expect(canvas.getByRole("group", { name: "Cart" })).toBeVisible()
    await expect(
      canvas.getByRole("textbox", { name: "Cart note" })
    ).toHaveValue("Gift")
    await expect(shipping).toBeEnabled()
    await expect(shipping.closest("li")).toHaveAttribute(
      "data-status",
      "upcoming"
    )
    await expect(canvas.getByRole("button", { name: "Payment" })).toBeDisabled()
    await userEvent.click(shipping)
    await expect(canvas.getByRole("group", { name: "Shipping" })).toBeVisible()
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  },
}

export const Controlled: Story = {
  beforeEach: spyConsole,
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
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Continue" }))
    const contact = canvas.getByRole("button", {
      name: "Contact Needs attention",
    })
    const item = contact.closest("li")!
    await expect(item).toHaveAttribute("data-error")
    const indicator = item.querySelector("[data-slot=stepper-indicator]")!
    await expect(getComputedStyle(indicator).backgroundColor).not.toBe(
      getComputedStyle(item.parentElement!).backgroundColor
    )
    await expect(canvas.getByRole("button", { name: "Company" })).toBeDisabled()

    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), "Jane")
    await userEvent.click(canvas.getByRole("button", { name: "Continue" }))
    await expect(item).not.toHaveAttribute("data-error")
    await expect(canvas.getByRole("group", { name: "Company" })).toHaveFocus()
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
  },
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
  play: async ({ canvas }) => {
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
      "data-status",
      "upcoming"
    )
    await userEvent.click(account)
    await expect(privacy).toHaveAccessibleName("Privacy Completed")
  },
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
  play: async ({ canvas }) => {
    const documents = canvas.getByRole("button", {
      name: "Documents Optional, Completed",
    })
    const item = documents.closest("li")!
    await expect(item).toHaveAttribute("data-optional")
    await expect(item).toHaveAttribute("data-status", "complete")
    const label = item.querySelector<HTMLElement>(
      "[data-slot=stepper-optional]"
    )!
    await expect(label).toBeVisible()
    await expect(label).toHaveAttribute("aria-hidden", "true")
    await expect(getComputedStyle(label).fontSize).toBe("12px")
    const description = canvas.getByText("ID card or contract")
    await expect(label.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      description.getBoundingClientRect().bottom - 1
    )
    await expect(
      canvas.getByRole("button", { name: "Contact Completed" })
    ).toBeEnabled()
    await expect(canvas.getAllByText("Optional")).toHaveLength(1)

    const thai = canvas.getByText("เอกสารแนบ")
    await expect(thai).toHaveTextContent("เอกสารแนบ ไม่บังคับ")
    const thaiLabel = thai
      .closest("li")!
      .querySelector<HTMLElement>("[data-slot=stepper-optional]")!
    await expect(thaiLabel).toHaveTextContent("ไม่บังคับ")
    await expect(thaiLabel.getBoundingClientRect().left).toBe(
      thai.getBoundingClientRect().left
    )
  },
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
  play: async ({ canvas }) => {
    const item = canvas.getAllByRole("listitem")[0]!
    const trigger = item.querySelector("[data-slot=stepper-trigger]")
    const hit = (selector: string) => {
      const box = item.querySelector(selector)!.getBoundingClientRect()
      return document.elementFromPoint(
        box.left + box.width / 2,
        box.top + box.height / 2
      )
    }
    await expect(hit("[data-slot=stepper-indicator]")).toBe(trigger)
    await expect(hit("[data-slot=stepper-description]")).toBe(trigger)
    await expect(hit("[data-slot=stepper-separator]")).not.toBe(trigger)
  },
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
  play: async ({ canvas }) => {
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
  },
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
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const items = canvas.getAllByRole("listitem")
    const [first, second] = items.map((item) => item.getBoundingClientRect())
    await expect(second!.top).toBeGreaterThanOrEqual(first!.bottom)
    const indicator = items[0]!.querySelector<HTMLElement>(
      "[data-slot=stepper-indicator]"
    )!
    const separator = items[0]!.querySelector<HTMLElement>(
      "[data-slot=stepper-separator]"
    )!
    const dot = indicator.getBoundingClientRect()
    const line = separator.getBoundingClientRect()
    await expect(line.width).toBe(1)
    await expect(line.left + line.width / 2).toBeCloseTo(
      dot.left + dot.width / 2,
      0
    )
    await expect(line.top).toBeGreaterThan(dot.bottom)
    await expect(line.height).toBeGreaterThan(16)
    const description = canvas.getByText("Upload an ID card or passport")
    await expect(description.getBoundingClientRect().left).toBeGreaterThan(
      dot.right
    )
    await expect(
      canvas.getByRole("button", { name: "Verify identity" })
    ).toHaveAttribute("aria-current", "step")
  },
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
  play: async ({ canvas }) => {
    const [large, small] = canvas
      .getAllByRole("list")
      .map((list) =>
        list.querySelector<HTMLElement>("[data-slot=stepper-indicator]")!
      )
    await expect(large!.getBoundingClientRect().width).toBe(32)
    await expect(small!.getBoundingClientRect().width).toBe(24)
    await expect(getComputedStyle(small!).fontSize).toBe("12px")
    const [, smallCart] = canvas.getAllByRole("button", { name: "Cart" })
    await expect(getComputedStyle(smallCart!).fontSize).toBe("14px")
  },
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
  play: async ({ canvas }) => {
    const indicator = canvas
      .getByRole("listitem")
      .querySelector("[data-slot=stepper-indicator]")!
    await expect(indicator).toHaveAttribute("aria-hidden", "true")
    const icon = indicator.querySelector("svg")!
    await expect(icon.getBoundingClientRect().width).toBe(16)
    await expect(indicator).not.toHaveTextContent("1")
  },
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
  play: async ({ canvas }) => {
    const list = canvas.getByRole("list")
    await expect(list.scrollWidth).toBe(list.clientWidth)
    await expect(list.getBoundingClientRect().width).toBeLessThanOrEqual(304)
    const done = canvas.getByRole("button", {
      name: `${thaiSteps[0]} เสร็จแล้ว`,
    })
    await expect(getComputedStyle(done).position).toBe("absolute")
    const current = canvas.getByRole("button", { name: thaiSteps[1] })
    await expect(getComputedStyle(current).position).not.toBe("absolute")
    await expect(current.getBoundingClientRect().width).toBeGreaterThan(40)
    await expect(getComputedStyle(canvas.getByText("ขั้นตอนที่ 2")).position).toBe(
      "absolute"
    )
    const upcoming = canvas.getByRole("button", { name: thaiSteps[3] })
    await expect(upcoming).toBeDisabled()
  },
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
  play: async ({ canvas }) => {
    const [narrow, wide] = canvas.getAllByRole("list")
    await expect(narrow).toHaveAttribute("data-many")
    const box = narrow!.closest(".border-dashed")!
    await expect(box.scrollWidth).toBe(box.clientWidth)
    const items = narrow!.querySelectorAll("li")
    await expect(items).toHaveLength(6)
    await expect(getComputedStyle(items[0]!).position).toBe("absolute")
    await expect(getComputedStyle(items[5]!).position).toBe("absolute")
    const current = items[2]!
    await expect(getComputedStyle(current).position).not.toBe("absolute")
    const count = current.querySelector<HTMLElement>(
      "[data-slot=stepper-count]"
    )!
    await expect(count).toBeVisible()
    await expect(count).toHaveTextContent("ขั้นตอน 3 จาก 6")
    await expect(count).toHaveAttribute("aria-hidden", "true")
    await expect(
      getComputedStyle(current.querySelector("[data-slot=stepper-separator]")!)
        .display
    ).toBe("none")
    await expect(count.getBoundingClientRect().right).toBeLessThanOrEqual(
      narrow!.getBoundingClientRect().right
    )

    await expect(
      wide!.querySelector("[data-slot=stepper-count]")
    ).not.toBeVisible()
    for (const item of wide!.querySelectorAll("li")) {
      await expect(getComputedStyle(item).position).not.toBe("absolute")
    }
    await expect(
      wide!.lastElementChild!.getBoundingClientRect().right
    ).toBeLessThanOrEqual(wide!.getBoundingClientRect().right)
  },
}

export const RightToLeft: Story = {
  render: () => (
    <Direction direction="rtl" className="w-[36rem]">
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
    </Direction>
  ),
  play: async ({ canvas }) => {
    const [first, second] = canvas
      .getAllByRole("listitem")
      .map((item) => item.getBoundingClientRect())
    await expect(first!.left).toBeGreaterThan(second!.left)
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-col gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="w-[36rem] bg-background p-3 text-foreground"
        >
          <Stepper defaultValue={1}>
            <Steps names={checkout} />
          </Stepper>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const lists = canvas.getAllByRole("list")
    const borders = lists.map(
      (list) =>
        getComputedStyle(list.querySelector("[data-slot=stepper-indicator]")!)
          .borderTopWidth
    )
    await expect(borders).toEqual(["2px", "1px", "1px"])
    const lines = lists.map(
      (list) =>
        list
          .querySelector("[data-slot=stepper-separator]")!
          .getBoundingClientRect().height
    )
    await expect(lines).toEqual([2, 1, 1])
    const weights = canvas
      .getAllByRole("button", { name: "Shipping" })
      .map((button) => getComputedStyle(button).fontWeight)
    await expect(weights[0]).toBe("700")
  },
}

export const KeyboardFocus: Story = {
  render: () => (
    <Stepper defaultValue={2} className="w-[36rem]">
      <Steps names={checkout} />
    </Stepper>
  ),
  play: async ({ canvas }) => {
    await userEvent.tab()
    const cart = canvas.getByRole("button", { name: "Cart Completed" })
    await expect(cart).toHaveFocus()
    const ring = getComputedStyle(cart, "::before")
    await expect(ring.boxShadow).not.toBe("none")
    await expect(ring.position).toBe("absolute")
    await userEvent.keyboard("{Enter}")
    await expect(cart).toHaveAttribute("aria-current", "step")
    await expect(cart).toHaveFocus()
  },
}

export const UnmountHidden: Story = {
  render: () => (
    <Stepper className="w-[36rem]">
      <Steps names={checkout} />
      <StepperContent step={0}>Cart items</StepperContent>
      <StepperContent step={1} keepMounted={false}>
        Shipping form
      </StepperContent>
    </Stepper>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Shipping form")).toBeNull()
  },
}

export const Misuse: Story = {
  beforeEach: spyConsole,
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
  play: async () => {
    await waitFor(() => expect(console.warn).toHaveBeenCalledTimes(2))
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("Stepper: `value` must be a whole number")
    )
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("StepperList: add an `aria-label`")
    )
  },
}

export const Validation: Story = {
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
  play: async ({ args, canvas }) => {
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
    await expect(canvas.getByRole("group", { name: "Review" })).toHaveFocus()
    // Nothing comes after the last step.
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled()

    await userEvent.click(canvas.getByRole("button", { name: "Edit details" }))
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
  },
}
