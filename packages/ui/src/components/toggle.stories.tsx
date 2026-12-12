import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconLayoutRows } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"
import { expect, fn, userEvent } from "storybook/test"

import { Toggle } from "@athene-x/ui/components/toggle"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Toggle",
  component: Toggle<string>,
  args: { children: "Compact view" },
} satisfies Meta<typeof Toggle<string>>

export default meta
type Story = StoryObj<typeof meta>

export const Controlled: Story = {
  render: function ControlledExample(args) {
    const [pressed, setPressed] = React.useState(false)
    return (
      <Toggle
        {...args}
        variant="outline"
        pressed={pressed}
        onPressedChange={setPressed}
      />
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const toggle = canvas.getByRole("button", {
      name: "Compact view",
      pressed: false,
    })
    await userEvent.tab()
    await expect(toggle).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(toggle).toHaveAttribute("aria-pressed", "true")
    await expect(
      canvas.getByRole("button", { name: "Compact view", pressed: true })
    ).toBe(toggle)
    await userEvent.keyboard(" ")
    await expect(toggle).toHaveAttribute("aria-pressed", "false")
  }),
}

const change = fn()

export const Disabled: Story = {
  args: { disabled: true, defaultPressed: true, onPressedChange: change },
  beforeEach: () => change.mockClear(),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { pressed: true })
    await expect(toggle).toBeDisabled()
    // Upstream's disabled toggle has pointer-events-none; click it anyway.
    await userEvent.setup({ pointerEventsCheck: 0 }).click(toggle)
    await expect(change).not.toHaveBeenCalled()
  }),
}

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Toggle key={size} size={size}>
          {size}
        </Toggle>
      ))}
      {(["icon-sm", "icon", "icon-lg"] as const).map((size) => (
        <Toggle key={size} size={size} aria-label={size}>
          <IconLayoutRows aria-hidden="true" />
        </Toggle>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const toggles = canvas.getAllByRole("button")
    // nova: upstream's h-7, h-8 and h-9, and the icon buttons are as square.
    await expect(
      toggles.map((toggle) => toggle.getBoundingClientRect().height)
    ).toEqual([28, 32, 36, 28, 32, 36])
    await expect(
      toggles.slice(3).map((toggle) => toggle.getBoundingClientRect().width)
    ).toEqual([28, 32, 36])
    await userEvent.click(toggles[3]!)
    await expect(toggles[3]).toHaveAttribute("aria-pressed", "true")
  }),
}

export const Uncontrolled: Story = {
  args: { onPressedChange: change },
  beforeEach: () => change.mockClear(),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Compact view" })
    await expect(toggle).toHaveAttribute("type", "button")
    await expect(toggle).toHaveAttribute("data-slot", "toggle")
    // Upstream sets no data-variant or data-size, so neither do we.
    await expect(toggle).not.toHaveAttribute("data-variant")
    await expect(toggle).not.toHaveAttribute("data-size")
    await expect(toggle).toHaveAttribute("aria-pressed", "false")
    await userEvent.tab()
    await userEvent.keyboard("{Enter}")
    await expect(toggle).toHaveAttribute("aria-pressed", "true")
    await expect(change).toHaveBeenLastCalledWith(true, expect.anything())
    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute("aria-pressed", "false")
    await expect(change).toHaveBeenLastCalledWith(false, expect.anything())
    await expect(change).toHaveBeenCalledTimes(2)
  }),
}

// Upstream's toggle, copied from its toggle.tsx (scripts/replicas.test.ts
// keeps the copy equal), to compare with.
// upstream-replica: toggle toggleVariants Toggle
const upstreamToggleVariants = cva(
  "cn-toggle group/toggle inline-flex items-center justify-center whitespace-nowrap outline-none hover:bg-muted focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "cn-toggle-variant-default",
        outline: "cn-toggle-variant-outline",
      },
      size: {
        default: "cn-toggle-size-default",
        sm: "cn-toggle-size-sm",
        lg: "cn-toggle-size-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function UpstreamToggle({
  className,
  variant = "default",
  size = "default",
  ...props
}: TogglePrimitive.Props & VariantProps<typeof upstreamToggleVariants>) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(upstreamToggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}
// end upstream-replica

const upstreamCases = [
  { name: "default", props: {} },
  { name: "outline", props: { variant: "outline" } },
  { name: "sm", props: { size: "sm" } },
  { name: "lg outline", props: { size: "lg", variant: "outline" } },
  { name: "pressed", props: { defaultPressed: true } },
  { name: "disabled", props: { disabled: true } },
  { name: "invalid", props: { "aria-invalid": true } },
] satisfies {
  name: string
  props: React.ComponentProps<typeof UpstreamToggle>
}[]

/**
 * Runs in every style. With upstream's props only, Toggle renders as
 * upstream's: the same element with the same class and attributes, and the
 * same computed style and box.
 */
export const ToggleMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map(({ name, props }, index) => (
        <div
          key={name}
          className="grid grid-cols-[10rem_10rem] items-start gap-2"
        >
          <div data-testid={`ours-${index}`} className="flex">
            <Toggle {...props}>{name}</Toggle>
          </div>
          <div data-testid={`upstream-${index}`} className="flex">
            <UpstreamToggle {...props}>{name}</UpstreamToggle>
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { name }] of upstreamCases.entries()) {
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      await expect(ours.childNodes, name).toHaveLength(1)
      const toggle = ours.firstElementChild!
      const upstream = theirs.firstElementChild!
      await expect(toggle.className, name).toBe(upstream.className)
      await expect(new Set(toggle.getAttributeNames()), name).toEqual(
        new Set(upstream.getAttributeNames())
      )
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

/**
 * Runs in every style. Each icon size is a square as high as the text
 * button of the size beside it (`icon` the default, `icon-sm` the sm,
 * `icon-lg` the lg); no prop is upstream's size; the caller's className wins
 * over an icon size.
 */
export const ToggleSizeInEveryStyle: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle size="sm">sm</Toggle>
      <Toggle>default</Toggle>
      <UpstreamToggle>upstream</UpstreamToggle>
      <Toggle size="lg">lg</Toggle>
      <Toggle size="sm" aria-label="sm with icon">
        <IconLayoutRows aria-hidden="true" />
      </Toggle>
      {(["icon-sm", "icon", "icon-lg"] as const).map((size) => (
        <Toggle key={size} size={size} aria-label={size}>
          <IconLayoutRows aria-hidden="true" />
        </Toggle>
      ))}
      <Toggle size="icon" className="size-12" aria-label="caller">
        <IconLayoutRows aria-hidden="true" />
      </Toggle>
      <Toggle size="icon" className="h-12 w-12" aria-label="caller h and w">
        <IconLayoutRows aria-hidden="true" />
      </Toggle>
    </div>
  ),
  play: async ({ canvas }) => {
    const box = (name: string) =>
      canvas.getByRole("button", { name }).getBoundingClientRect()
    const pairs = [
      ["icon-sm", "sm"],
      ["icon", "default"],
      ["icon-lg", "lg"],
    ] as const
    for (const [icon, text] of pairs) {
      await expect(box(icon).width, icon).toBe(box(icon).height)
      await expect(box(icon).height, icon).toBe(box(text).height)
    }
    // icon-sm has the rounding and icon size of the sm toggle beside it.
    const look = (name: string) => {
      const button = canvas.getByRole("button", { name })
      return {
        radius: getComputedStyle(button).borderTopLeftRadius,
        icon: button.querySelector("svg")!.getBoundingClientRect().width,
      }
    }
    await expect(look("icon-sm")).toEqual(look("sm with icon"))
    await expect(box("sm").height).toBeLessThan(box("default").height)
    await expect(box("default").height).toBeLessThan(box("lg").height)
    await expect(box("default").height).toBe(box("upstream").height)
    await expect(box("caller").width).toBe(48)
    await expect(box("caller").height).toBe(48)
    await expect(box("caller h and w").width).toBe(48)
    await expect(box("caller h and w").height).toBe(48)
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid grid-cols-[repeat(6,max-content)] items-center gap-2">
      {(["default", "outline"] as const).flatMap((variant) =>
        (["sm", "default", "lg", "icon-sm", "icon", "icon-lg"] as const).map(
          (size) => (
            <Toggle
              key={`${variant}-${size}`}
              variant={variant}
              size={size}
              defaultPressed={size === "default"}
              aria-label={`${variant} ${size}`}
            >
              {size.startsWith("icon") ? (
                <IconLayoutRows aria-hidden="true" />
              ) : (
                size
              )}
            </Toggle>
          )
        )
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
