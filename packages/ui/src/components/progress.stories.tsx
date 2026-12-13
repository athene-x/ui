import { Progress as ProgressPrimitive } from "@base-ui/react/progress"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { useState } from "react"
import { expect, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Item, ItemContent, ItemTitle } from "@athene-x/ui/components/item"
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@athene-x/ui/components/progress"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Progress",
  component: Progress,
  args: { value: 20 },
} satisfies Meta<typeof Progress>

export default meta
type Story = StoryObj<typeof meta>

const part = (root: Element, slot: string) =>
  root.querySelector<HTMLElement>(`[data-slot=progress-${slot}]`)!

const fillWidth = (bar: Element) =>
  part(bar, "indicator").getBoundingClientRect().width

export const Determinate: Story = {
  args: { value: 15, min: 10, max: 30 },
  render: (args) => (
    <Progress {...args} className="w-48" locale="en">
      <ProgressLabel>Importing contacts</ProgressLabel>
      <ProgressValue />
    </Progress>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "Importing contacts" })
    await expect(bar).toHaveAttribute("aria-valuenow", "15")
    await expect(canvas.getByText("25%")).toBeVisible()
    await expect(fillWidth(bar)).toBe(48)
  }),
}

export const Indeterminate: Story = {
  args: { value: null, "aria-label": "Uploading" },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "Uploading" })
    await expect(bar).not.toHaveAttribute("aria-valuenow")
  }),
}

export const Bounds: Story = {
  render: () => (
    <div className="grid w-48 gap-4">
      <Progress value={0} locale="en">
        <ProgressLabel>Not started</ProgressLabel>
        <ProgressValue />
      </Progress>
      <Progress value={100} locale="en">
        <ProgressLabel>Finished</ProgressLabel>
        <ProgressValue />
      </Progress>
      <Progress value={150} locale="en">
        <ProgressLabel>Over the max</ProgressLabel>
        <ProgressValue />
      </Progress>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bar = (name: string) => canvas.getByRole("progressbar", { name })

    await expect(bar("Not started")).toHaveAttribute("aria-valuenow", "0")
    await expect(bar("Not started")).toHaveAttribute("data-progressing")
    await expect(bar("Not started")).not.toHaveAttribute("data-complete")
    await expect(canvas.getByText("0%")).toBeVisible()
    await expect(fillWidth(bar("Not started"))).toBe(0)

    await expect(bar("Finished")).toHaveAttribute("data-complete")
    await expect(fillWidth(bar("Finished"))).toBe(192)

    // Values past the max are clamped for both the text and the fill.
    await expect(bar("Over the max")).toHaveAttribute("aria-valuenow", "100")
    await expect(bar("Over the max")).toHaveAttribute("data-complete")
    await expect(canvas.getAllByText("100%")).toHaveLength(2)
    await expect(fillWidth(bar("Over the max"))).toBe(192)
  }),
}

export const FormattedValue: Story = {
  args: { value: 50, max: 200 },
  render: (args) => (
    <Progress
      {...args}
      className="w-64"
      locale="en"
      format={{ style: "unit", unit: "megabyte", unitDisplay: "narrow" }}
      getAriaValueText={(formatted, value) =>
        `${formatted} of 200MB uploaded (${value})`
      }
    >
      <ProgressLabel>Uploading video</ProgressLabel>
      <ProgressValue />
    </Progress>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "Uploading video" })
    await expect(canvas.getByText("50MB")).toBeVisible()
    await expect(bar).toHaveAttribute("aria-valuenow", "50")
    await expect(bar).toHaveAttribute("aria-valuemax", "200")
    await expect(bar).toHaveAttribute(
      "aria-valuetext",
      "50MB of 200MB uploaded (50)"
    )
    await expect(fillWidth(bar)).toBe(64)
  }),
}

export const CustomValueText: Story = {
  args: { value: 1, max: 4 },
  render: (args) => (
    <Progress
      {...args}
      className="w-64"
      getAriaValueText={(_, value) => `ขั้นตอนที่ ${value} จาก 4`}
    >
      <ProgressLabel>ตั้งค่าบัญชี</ProgressLabel>
      <ProgressValue>{(_, value) => `${value} / 4 ขั้นตอน`}</ProgressValue>
    </Progress>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "ตั้งค่าบัญชี" })
    const value = canvas.getByText("1 / 4 ขั้นตอน")
    await expect(value).toHaveAttribute("data-slot", "progress-value")
    await expect(bar).toHaveAttribute("aria-valuetext", "ขั้นตอนที่ 1 จาก 4")
    await expect(bar).toHaveAttribute("aria-valuenow", "1")
    await expect(fillWidth(bar)).toBe(64)
  }),
}

export const ExternalLabel: Story = {
  args: { value: 70 },
  render: (args) => (
    <div className="grid w-64 gap-2">
      <h2 id="storage-heading" className="text-base font-semibold">
        พื้นที่จัดเก็บ
      </h2>
      <p id="storage-note" className="text-sm">
        ใช้ไป 7 GB จาก 10 GB
      </p>
      <Progress
        {...args}
        aria-labelledby="storage-heading"
        aria-describedby="storage-note"
      />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "พื้นที่จัดเก็บ" })
    await expect(bar).toHaveAccessibleDescription("ใช้ไป 7 GB จาก 10 GB")
    await expect(part(bar, "label")).toBeNull()
    await expect(part(bar, "value")).toBeNull()
  }),
}

export const LongLabel: Story = {
  args: { value: 42 },
  render: (args) => (
    <Progress {...args} className="w-40" locale="en">
      <ProgressLabel className="wrap-anywhere">
        กำลังซิงค์รายชื่อผู้ติดต่อทั้งหมดจากบัญชีอีเมลของคุณ ContactSynchronizationInProgress
      </ProgressLabel>
      <ProgressValue />
    </Progress>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar")
    const label = part(bar, "label")
    const track = part(bar, "track")
    await expect(bar.scrollWidth).toBe(bar.clientWidth)
    await expect(label.getBoundingClientRect().height).toBeGreaterThan(
      parseFloat(getComputedStyle(label).lineHeight) * 2
    )
    await expect(track.getBoundingClientRect().width).toBe(160)
    await expect(track.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      label.getBoundingClientRect().bottom
    )
  }),
}

export const Live: Story = {
  render: function LiveExample() {
    const [value, setValue] = useState<number | null>(null)
    return (
      <div className="grid w-48 gap-3">
        <Button
          size="sm"
          className="justify-self-start"
          onClick={() =>
            setValue((current) => Math.min((current ?? 0) + 50, 100))
          }
        >
          Advance
        </Button>
        <Progress value={value} locale="en">
          <ProgressLabel>Exporting report</ProgressLabel>
          {/* Base UI passes the string "indeterminate", not null, as the
              formatted value while indeterminate, so branch on the value. */}
          <ProgressValue>
            {(formatted, current) =>
              current === null ? "Preparing…" : formatted
            }
          </ProgressValue>
        </Progress>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "Exporting report" })
    const advance = canvas.getByRole("button", { name: "Advance" })
    await expect(bar).toHaveAttribute("data-indeterminate")
    await expect(bar).toHaveAttribute(
      "aria-valuetext",
      "indeterminate progress"
    )
    await expect(canvas.getByText("Preparing…")).toBeVisible()

    await userEvent.click(advance)
    await expect(bar).not.toHaveAttribute("data-indeterminate")
    await expect(bar).toHaveAttribute("aria-valuenow", "50")
    await expect(canvas.getByText("50%")).toBeVisible()
    await waitFor(() => expect(fillWidth(bar)).toBe(96))

    await userEvent.click(advance)
    await expect(bar).toHaveAttribute("data-complete")
    await waitFor(() => expect(fillWidth(bar)).toBe(192))

    await userEvent.click(advance)
    await expect(bar).toHaveAttribute("aria-valuenow", "100")
  }),
}

const variants = [undefined, "brand", "success", "warning"] as const

export const Matrix: Story = {
  render: () => (
    <div className="grid w-64 gap-4">
      {([undefined, "lg"] as const).map((size) =>
        variants.map((variant) => (
          <Progress
            key={`${size}-${variant}`}
            value={60}
            size={size}
            variant={variant}
            locale="en"
          >
            <ProgressLabel>
              {variant ?? "default"} {size}
            </ProgressLabel>
            <ProgressValue />
          </Progress>
        ))
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// Our sizes and colours are the same right to left.
export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl" className="w-48">
      <Progress value={25} size="lg" variant="brand" aria-label="كبير" />
      <span data-testid="brand" className="bg-brand">
        x
      </span>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "كبير" })
    const track = part(bar, "track").getBoundingClientRect()
    const fill = part(bar, "indicator").getBoundingClientRect()
    await expect(fill.right).toBe(track.right)
    await expect(fill.width).toBe(48)
    await expect([track.height, fill.height]).toEqual([8, 8])
    await expect(getComputedStyle(part(bar, "indicator")).backgroundColor).toBe(
      getComputedStyle(canvas.getByTestId("brand")).backgroundColor
    )
    // Neither prop sets an attribute, on the root or on what it renders.
    for (const element of [bar, part(bar, "track"), part(bar, "indicator")]) {
      for (const name of ["data-size", "data-variant", "size", "variant"]) {
        await expect(element).not.toHaveAttribute(name)
      }
    }
  }),
}

// upstream-replica: progress Progress ProgressTrack ProgressIndicator ProgressLabel ProgressValue
function UpstreamProgress({
  className,
  children,
  value,
  ...props
}: ProgressPrimitive.Root.Props) {
  return (
    <ProgressPrimitive.Root
      value={value}
      data-slot="progress"
      className={cn("cn-progress-root flex flex-wrap gap-3", className)}
      {...props}
    >
      {children}
      <UpstreamProgressTrack>
        <UpstreamProgressIndicator />
      </UpstreamProgressTrack>
    </ProgressPrimitive.Root>
  )
}

function UpstreamProgressTrack({
  className,
  ...props
}: ProgressPrimitive.Track.Props) {
  return (
    <ProgressPrimitive.Track
      className={cn(
        "cn-progress-track relative flex w-full items-center overflow-x-hidden",
        className
      )}
      data-slot="progress-track"
      {...props}
    />
  )
}

function UpstreamProgressIndicator({
  className,
  ...props
}: ProgressPrimitive.Indicator.Props) {
  return (
    <ProgressPrimitive.Indicator
      data-slot="progress-indicator"
      className={cn("cn-progress-indicator h-full transition-all", className)}
      {...props}
    />
  )
}

function UpstreamProgressLabel({
  className,
  ...props
}: ProgressPrimitive.Label.Props) {
  return (
    <ProgressPrimitive.Label
      className={cn("cn-progress-label", className)}
      data-slot="progress-label"
      {...props}
    />
  )
}

function UpstreamProgressValue({
  className,
  ...props
}: ProgressPrimitive.Value.Props) {
  return (
    <ProgressPrimitive.Value
      className={cn("cn-progress-value", className)}
      data-slot="progress-value"
      {...props}
    />
  )
}
// end upstream-replica

/** With upstream's props only, the DOM and look are upstream's. */
export const ProgressMatchesUpstream: Story = {
  render: () => (
    <div className="flex items-start gap-4">
      {(
        [
          ["ours", Progress, ProgressLabel, ProgressValue],
          [
            "theirs",
            UpstreamProgress,
            UpstreamProgressLabel,
            UpstreamProgressValue,
          ],
        ] as const
      ).map(([id, Bar, Label, Value]) => (
        // The transform makes each copy the containing block of Base UI's
        // fixed, visually hidden spans, so their boxes compare too.
        <div
          key={id}
          data-testid={id}
          className="grid w-80 transform-gpu gap-4"
        >
          <Bar value={25} className="w-full" aria-label={`Plain ${id}`} />
          <Bar value={null} aria-label={`Busy ${id}`} />
          <Bar value={56}>
            <Label>Upload progress</Label>
            <Value />
          </Bar>
          {/* Upstream's example puts items in an ItemGroup, whose role="list"
              fails aria-required-children; the item alone is the placement. */}
          <Item size="xs" className="px-0">
            <ItemContent>
              <ItemTitle>document.pdf</ItemTitle>
            </ItemContent>
            <ItemContent>
              <Bar
                value={45}
                className="w-32"
                aria-label={`document.pdf ${id}`}
              />
            </ItemContent>
          </Item>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    const names = (root: HTMLElement) =>
      [...root.querySelectorAll("[data-slot^=progress]")].map(
        (element) => new Set(element.getAttributeNames())
      )
    await expect(names(ours)).toEqual(names(theirs))
  },
}

/**
 * In every style `lg` is one spacing unit thicker than upstream's track, a
 * `variant` paints the indicator in that colour, no prop is upstream's, and
 * the caller's classes beat ours.
 */
export const ProgressSizeAndVariantInEveryStyle: Story = {
  render: () => (
    <div className="grid w-64 gap-3">
      <UpstreamProgress value={60} aria-label="replica" />
      <Progress value={60} aria-label="plain" />
      <Progress value={60} size="default" aria-label="named" />
      <Progress value={60} size="lg" aria-label="lg" />
      <Progress
        value={60}
        size="lg"
        aria-label="caller size"
        className="[&_[data-slot=progress-track]]:h-6"
      />
      {(["brand", "success", "warning"] as const).map((variant) => (
        <React.Fragment key={variant}>
          <span data-testid={`${variant}-swatch`} className={`bg-${variant}`}>
            x
          </span>
          <Progress value={60} variant={variant} aria-label={variant} />
          <Progress
            value={60}
            variant={variant}
            aria-label={`${variant} caller`}
            className="**:data-[slot=progress-indicator]:bg-destructive"
          />
        </React.Fragment>
      ))}
      <span data-testid="caller-swatch" className="bg-destructive">
        x
      </span>
    </div>
  ),
  play: async ({ canvas }) => {
    const bar = (name: string) => canvas.getByRole("progressbar", { name })
    const height = (name: string, slot = "track") =>
      part(bar(name), slot).getBoundingClientRect().height
    const colour = (name: string, slot = "indicator") =>
      getComputedStyle(part(bar(name), slot)).backgroundColor
    const swatch = (id: string) =>
      getComputedStyle(canvas.getByTestId(id)).backgroundColor

    const track = height("replica")
    await expect(height("plain")).toBe(track)
    await expect(height("named")).toBe(track)
    await expect(height("lg")).toBe(track + 4)
    await expect(height("lg", "indicator")).toBe(track + 4)
    await expect(height("caller size")).toBe(24)

    await expect(colour("plain")).toBe(colour("replica"))
    for (const variant of ["brand", "success", "warning"]) {
      await expect(colour(variant)).toBe(swatch(`${variant}-swatch`))
      await expect(colour(variant)).not.toBe(colour("replica"))
      await expect(colour(variant, "track")).toBe(colour("replica", "track"))
      await expect(colour(`${variant} caller`)).toBe(swatch("caller-swatch"))
    }
  },
}
