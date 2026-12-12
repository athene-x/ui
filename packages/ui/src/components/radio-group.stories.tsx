import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { DirectionProvider } from "@athene-x/ui/components/direction"
import { Label } from "@athene-x/ui/components/label"
import { RadioGroup, RadioGroupItem } from "@athene-x/ui/components/radio-group"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
  type Snapshot,
} from "../internal/story"

const meta = {
  title: "Components/RadioGroup",
  component: RadioGroup,
} satisfies Meta<typeof RadioGroup>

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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
}

export const ReadOnly: Story = {
  render: () => (
    <RadioGroup aria-label="Contact method" defaultValue="email" readOnly>
      <ContactChoices />
    </RadioGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("radiogroup")
    await expect(group).toHaveAttribute("aria-readonly", "true")
    await userEvent.click(canvas.getByText("Chat"))
    await expect(canvas.getByRole("radio", { name: "Email" })).toBeChecked()
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("radiogroup")
    await expect(getComputedStyle(group).display).toBe("flex")
    await expect(getComputedStyle(group).flexWrap).toBe("wrap")
    // orientation is a class, not an attribute.
    await expect(group).not.toHaveAttribute("data-orientation")
    await expect(group).not.toHaveAttribute("orientation")
    const radios = canvas.getAllByRole("radio")
    await expect(radios[2]!.getBoundingClientRect().top).toBeGreaterThan(
      radios[0]!.getBoundingClientRect().top
    )
    await expect(group.scrollWidth).toBe(group.clientWidth)
  }),
}

const valueChange = fn()

export const Controlled: Story = {
  beforeEach: () => valueChange.mockClear(),
  render: function Example() {
    const [value, setValue] = React.useState("email")
    return (
      <div className="grid gap-3">
        <RadioGroup
          aria-label="Contact method"
          value={value}
          onValueChange={(next) => {
            valueChange(next)
            setValue(next as string)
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("radiogroup", { name: "Locked" })
    const lockedA = canvas.getByRole("radio", { name: "Locked A" })
    const lockedB = canvas.getByRole("radio", { name: "Locked B" })
    // Vertical is upstream's grid, with no attribute of ours.
    await expect(group).not.toHaveAttribute("data-orientation")
    await expect(getComputedStyle(group).display).toBe("grid")
    await expect(lockedB).toHaveAttribute("aria-disabled", "true")
    await userEvent.click(lockedB, { pointerEventsCheck: 0 })
    await expect(lockedA).toBeChecked()
    await expect(lockedB).not.toBeChecked()

    const missing = canvas.getByRole("radio", { name: "Missing" })
    const fine = canvas.getByRole("radio", { name: "Fine" })
    await expect(missing).toBeInvalid()
    await userEvent.click(fine)
    await expect(fine).toBeChecked()
    await expect(missing).not.toBeChecked()
  }),
}

export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl">
      <DirectionProvider direction="rtl">
        <RadioGroup
          aria-label="طريقة التواصل"
          defaultValue="email"
          orientation="horizontal"
        >
          <ContactChoices />
        </RadioGroup>
      </DirectionProvider>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
}

/**
 * Runs in every style (Review Focus 4). Inside `dir="rtl"` a horizontal
 * group starts at the right edge and runs leftward, and wraps; an `lg`
 * item's dot stays centred in its circle.
 */
export const HorizontalRightToLeft: Story = {
  render: () => (
    <div dir="rtl" className="w-40">
      <DirectionProvider direction="rtl">
        <RadioGroup
          aria-label="الحجم"
          defaultValue="a"
          orientation="horizontal"
        >
          {["a", "b", "c", "d"].map((value) => (
            <div key={value} className="flex items-center gap-2">
              <RadioGroupItem size="lg" value={value} id={`rtl-${value}`} />
              <Label htmlFor={`rtl-${value}`}>خيار {value}</Label>
            </div>
          ))}
        </RadioGroup>
      </DirectionProvider>
    </div>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("radiogroup").getBoundingClientRect()
    const radios = canvas.getAllByRole("radio")
    const box = (index: number) => radios[index]!.getBoundingClientRect()
    // The first choice's radio sits at the right edge, the next to its left.
    await expect(Math.round(box(0).right)).toBe(Math.round(group.right))
    await expect(box(1).right).toBeLessThan(box(0).left)
    await expect(box(1).top).toBe(box(0).top)
    // The row wraps inside the narrow box.
    await expect(box(3).top).toBeGreaterThan(box(0).top)
    const dot = radios[0]!
      .querySelector("[data-slot=radio-group-indicator] > span")!
      .getBoundingClientRect()
    await expect(
      Math.abs(dot.left + dot.width / 2 - (box(0).left + box(0).width / 2))
    ).toBeLessThanOrEqual(0.5)
    await expect(
      Math.abs(dot.top + dot.height / 2 - (box(0).top + box(0).height / 2))
    ).toBeLessThanOrEqual(0.5)
  },
}

// Upstream's radio group, copied from its radio-group.tsx
// (scripts/replicas.test.ts keeps the copy equal), to compare with.
// upstream-replica: radio-group RadioGroup RadioGroupItem
function UpstreamRadioGroup({
  className,
  ...props
}: RadioGroupPrimitive.Props) {
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      className={cn("cn-radio-group w-full", className)}
      {...props}
    />
  )
}

function UpstreamRadioGroupItem({
  className,
  ...props
}: RadioPrimitive.Root.Props) {
  return (
    <RadioPrimitive.Root
      data-slot="radio-group-item"
      className={cn(
        "cn-radio-group-item group/radio-group-item peer relative aspect-square shrink-0 border outline-none after:absolute after:-inset-x-3 after:-inset-y-2 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <RadioPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="cn-radio-group-indicator"
      >
        <span className="cn-radio-group-indicator-icon" />
      </RadioPrimitive.Indicator>
    </RadioPrimitive.Root>
  )
}
// end upstream-replica

const upstreamItems = [
  { value: "a", props: {} },
  { value: "b", props: {} },
  { value: "c", props: { disabled: true } },
  { value: "d", props: { "aria-invalid": true } },
] satisfies {
  value: string
  props: Partial<RadioPrimitive.Root.Props>
}[]

const upstreamCases = [
  { name: "checked", props: { defaultValue: "b" } },
  { name: "none checked", props: {} },
  { name: "disabled", props: { defaultValue: "a", disabled: true } },
] satisfies { name: string; props: RadioGroupPrimitive.Props }[]

/** Base UI's hidden inputs are placed against the page, not the group. */
function withoutInputs(parts: Snapshot): Snapshot {
  return parts.filter((part) => part.tag !== "INPUT")
}

/**
 * Runs in every style. With upstream's props only, RadioGroup and
 * RadioGroupItem render as upstream's: the same elements with the same
 * classes and attributes, and the same computed style and boxes.
 */
export const RadioGroupMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {upstreamCases.map(({ name, props }, index) => (
        <div key={name} className="grid grid-cols-[8rem_8rem] gap-4">
          <div data-testid={`ours-${index}`}>
            <RadioGroup aria-label={`${name} ours`} {...props}>
              {upstreamItems.map((item) => (
                <RadioGroupItem
                  key={item.value}
                  value={item.value}
                  aria-label={item.value}
                  {...item.props}
                />
              ))}
            </RadioGroup>
          </div>
          <div data-testid={`upstream-${index}`}>
            <UpstreamRadioGroup aria-label={`${name} upstream`} {...props}>
              {upstreamItems.map((item) => (
                <UpstreamRadioGroupItem
                  key={item.value}
                  value={item.value}
                  aria-label={item.value}
                  {...item.props}
                />
              ))}
            </UpstreamRadioGroup>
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

/**
 * Runs in every style. `lg` is one spacing step larger than upstream's
 * circle and its dot half a step larger; no prop is upstream's size; the
 * caller's className wins over `lg`.
 */
export const RadioGroupSizeInEveryStyle: Story = {
  render: () => (
    <div className="flex items-start gap-4">
      <RadioGroup aria-label="ours" defaultValue="lg" className="flex w-auto">
        <RadioGroupItem value="default" aria-label="default" />
        <RadioGroupItem value="lg" size="lg" aria-label="lg" />
        <RadioGroupItem
          value="caller"
          size="lg"
          className="size-8"
          aria-label="caller"
        />
      </RadioGroup>
      <RadioGroup aria-label="checked" defaultValue="default">
        <RadioGroupItem value="default" aria-label="default checked" />
      </RadioGroup>
      <UpstreamRadioGroup aria-label="upstream" defaultValue="upstream">
        <UpstreamRadioGroupItem value="upstream" aria-label="upstream" />
      </UpstreamRadioGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    const box = (name: string) =>
      canvas.getByRole("radio", { name }).getBoundingClientRect()
    const dot = (name: string) =>
      canvas
        .getByRole("radio", { name })
        .querySelector("[data-slot=radio-group-indicator] > span")!
        .getBoundingClientRect()

    // One spacing step is 4px; half a step is 2px.
    await expect(box("lg").width).toBe(box("default").width + 4)
    await expect(box("lg").height).toBe(box("default").height + 4)
    await expect(dot("lg").width).toBe(dot("default checked").width + 2)

    await expect([box("default").width, box("default").height]).toEqual([
      box("upstream").width,
      box("upstream").height,
    ])
    await expect(dot("default checked").width).toBe(dot("upstream").width)

    await expect([box("caller").width, box("caller").height]).toEqual([32, 32])
  },
}

// Upstream's dot is larger in dark mode in luma and rhea: lg follows it.
export const RadioGroupSizeInEveryStyleDark = inDark(RadioGroupSizeInEveryStyle)

export const Matrix: Story = {
  render: () => (
    <div className="grid w-80 gap-4">
      {(["default", "lg"] as const).map((size) => (
        <React.Fragment key={size}>
          {(["vertical", "horizontal"] as const).map((orientation) => (
            <RadioGroup
              key={orientation}
              aria-label={`${size} ${orientation}`}
              orientation={orientation}
              defaultValue="checked"
            >
              {["unchecked", "checked", "disabled", "invalid"].map((state) => (
                <div key={state} className="flex items-center gap-2">
                  <RadioGroupItem
                    size={size}
                    value={state}
                    id={`${size}-${orientation}-${state}`}
                    disabled={state === "disabled"}
                    aria-invalid={state === "invalid" || undefined}
                  />
                  <Label htmlFor={`${size}-${orientation}-${state}`}>
                    {state}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          ))}
        </React.Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
