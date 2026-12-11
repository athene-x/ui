import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Direction } from "@athene-x/ui/components/direction"
import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@athene-x/ui/components/progress"

const meta = {
  title: "Components/Progress",
  component: Progress,
  args: { value: 20 },
} satisfies Meta<typeof Progress>

export default meta
type Story = StoryObj<typeof meta>

export const Determinate: Story = {
  args: { value: 15, min: 10, max: 30 },
  render: (args) => (
    <Progress {...args} className="w-48" locale="en">
      <ProgressLabel>Importing contacts</ProgressLabel>
      <ProgressValue />
    </Progress>
  ),
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "Importing contacts" })
    await expect(bar).toHaveAttribute("aria-valuenow", "15")
    await expect(canvas.getByText("25%")).toBeVisible()
    const fill = bar.querySelector("[data-slot=progress-indicator]")!
    await expect(fill.getBoundingClientRect().width).toBe(48)
    await expect(fill.getBoundingClientRect().height).toBe(8)
  },
}

export const Indeterminate: Story = {
  args: { value: null, "aria-label": "Uploading" },
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "Uploading" })
    await expect(bar).not.toHaveAttribute("aria-valuenow")
    const style = getComputedStyle(
      bar.querySelector("[data-slot=progress-indicator]")!
    )
    await expect(style.animationName).toBe("pulse")
    await expect(style.backgroundImage).toContain("repeating-linear-gradient")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme, index) => (
        <Direction
          key={theme}
          direction="rtl"
          data-theme={theme}
          className="w-32 bg-background p-2 text-foreground"
        >
          <Progress
            value={index === 2 ? 100 : 50}
            size={(["sm", "default", "lg"] as const)[index]}
            variant={(["default", "warning", "success"] as const)[index]}
            track={
              <ProgressTrack>
                <ProgressIndicator />
              </ProgressTrack>
            }
          >
            <ProgressLabel>استيراد جهات الاتصال</ProgressLabel>
          </Progress>
        </Direction>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const bars = canvas.getAllByRole("progressbar", {
      name: "استيراد جهات الاتصال",
    })
    await expect(document.documentElement).toHaveClass("dark")
    await expect(bars[2]).toHaveAttribute("data-complete")
    const fills = bars.map((bar) =>
      bar.querySelector("[data-slot=progress-indicator]")!
    )
    await expect(
      fills.map((fill) => fill.getBoundingClientRect().height)
    ).toEqual([6, 8, 12])
    await expect(
      new Set(fills.map((fill) => getComputedStyle(fill).backgroundColor)).size
    ).toBe(3)
    for (const fill of fills) {
      await expect(fill.getBoundingClientRect().right).toBe(
        fill.parentElement!.getBoundingClientRect().right
      )
    }
  },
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
  play: async ({ canvas }) => {
    const bar = (name: string) => canvas.getByRole("progressbar", { name })
    const fill = (name: string) =>
      bar(name).querySelector("[data-slot=progress-indicator]")!

    await expect(bar("Not started")).toHaveAttribute("aria-valuenow", "0")
    await expect(bar("Not started")).toHaveAttribute("data-progressing")
    await expect(bar("Not started")).not.toHaveAttribute("data-complete")
    await expect(canvas.getByText("0%")).toBeVisible()
    await expect(fill("Not started").getBoundingClientRect().width).toBe(0)

    await expect(bar("Finished")).toHaveAttribute("data-complete")
    await expect(fill("Finished").getBoundingClientRect().width).toBe(
      fill("Finished").parentElement!.getBoundingClientRect().width
    )

    // Values past the max are clamped for both the text and the fill.
    await expect(bar("Over the max")).toHaveAttribute("aria-valuenow", "100")
    await expect(bar("Over the max")).toHaveAttribute("data-complete")
    await expect(canvas.getAllByText("100%")).toHaveLength(2)
    await expect(fill("Over the max").getBoundingClientRect().width).toBe(192)
  },
}

export const Sizes: Story = {
  render: (args) => (
    <div className="grid w-48 gap-4">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Progress key={size} {...args} size={size}>
          <ProgressLabel>{size}</ProgressLabel>
        </Progress>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const heights = ["sm", "default", "lg"].map((name) => {
      const bar = canvas.getByRole("progressbar", { name })
      const track = bar.querySelector("[data-slot=progress-track]")!
      return [
        track.getBoundingClientRect().height,
        bar
          .querySelector("[data-slot=progress-indicator]")!
          .getBoundingClientRect().height,
      ]
    })
    await expect(heights).toEqual([
      [6, 6],
      [8, 8],
      [12, 12],
    ])
    for (const name of ["sm", "default", "lg"]) {
      await expect(getComputedStyle(canvas.getByText(name)).fontSize).toBe(
        "14px"
      )
    }
  },
}

export const Variants: Story = {
  args: { value: 60 },
  render: (args) => (
    <div className="grid w-48 gap-4">
      {(["default", "success", "warning"] as const).map((variant) => (
        <Progress key={variant} {...args} variant={variant}>
          <ProgressLabel>{variant}</ProgressLabel>
          <ProgressValue />
        </Progress>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const colors = ["default", "success", "warning"].map(
      (name) =>
        getComputedStyle(
          canvas
            .getByRole("progressbar", { name })
            .querySelector("[data-slot=progress-indicator]")!
        ).backgroundColor
    )
    await expect(new Set(colors).size).toBe(3)
    for (const color of colors) {
      await expect(color).not.toBe("rgba(0, 0, 0, 0)")
    }
    await expect(
      new Set(
        ["default", "success", "warning"].map(
          (name) =>
            getComputedStyle(
              canvas
                .getByRole("progressbar", { name })
                .querySelector("[data-slot=progress-track]")!
            ).backgroundColor
        )
      ).size
    ).toBe(1)
  },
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
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "Uploading video" })
    await expect(canvas.getByText("50MB")).toBeVisible()
    await expect(bar).toHaveAttribute("aria-valuenow", "50")
    await expect(bar).toHaveAttribute("aria-valuemax", "200")
    await expect(bar).toHaveAttribute(
      "aria-valuetext",
      "50MB of 200MB uploaded (50)"
    )
    await expect(
      bar
        .querySelector("[data-slot=progress-indicator]")!
        .getBoundingClientRect().width
    ).toBe(64)
  },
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
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "ตั้งค่าบัญชี" })
    const value = canvas.getByText("1 / 4 ขั้นตอน")
    await expect(value).toHaveAttribute("data-slot", "progress-value")
    await expect(bar).toHaveAttribute("aria-valuetext", "ขั้นตอนที่ 1 จาก 4")
    await expect(bar).toHaveAttribute("aria-valuenow", "1")
    await expect(
      bar
        .querySelector("[data-slot=progress-indicator]")!
        .getBoundingClientRect().width
    ).toBe(64)
  },
}

export const ExternalLabel: Story = {
  args: { value: 70 },
  render: (args) => (
    <div className="grid w-64 gap-2">
      <h2 id="storage-heading" className="text-base font-semibold">
        พื้นที่จัดเก็บ
      </h2>
      <p id="storage-note" className="text-sm text-muted-foreground">
        ใช้ไป 7 GB จาก 10 GB
      </p>
      <Progress
        {...args}
        aria-labelledby="storage-heading"
        aria-describedby="storage-note"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "พื้นที่จัดเก็บ" })
    await expect(bar).toHaveAccessibleDescription("ใช้ไป 7 GB จาก 10 GB")
    await expect(bar.querySelector("[data-slot=progress-label]")).toBeNull()
    await expect(bar.querySelector("[data-slot=progress-value]")).toBeNull()
    await expect(bar.getBoundingClientRect().height).toBe(8)
  },
}

export const LongLabel: Story = {
  args: { value: 42 },
  render: (args) => (
    <Progress {...args} className="w-40" locale="en">
      <ProgressLabel>
        กำลังซิงค์รายชื่อผู้ติดต่อทั้งหมดจากบัญชีอีเมลของคุณ ContactSynchronizationInProgress
      </ProgressLabel>
      <ProgressValue />
    </Progress>
  ),
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar")
    const label = bar.querySelector<HTMLElement>("[data-slot=progress-label]")!
    const value = canvas.getByText("42%")
    const track = bar.querySelector("[data-slot=progress-track]")!
    await expect(bar.scrollWidth).toBe(bar.clientWidth)
    await expect(label.getBoundingClientRect().height).toBeGreaterThan(
      parseFloat(getComputedStyle(label).lineHeight) * 2
    )
    await expect(value.getBoundingClientRect().top).toBe(
      label.getBoundingClientRect().top
    )
    await expect(value.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      label.getBoundingClientRect().right
    )
    await expect(value.getBoundingClientRect().right).toBe(
      bar.getBoundingClientRect().right
    )
    await expect(track.getBoundingClientRect().width).toBe(160)
    await expect(track.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      label.getBoundingClientRect().bottom
    )
  },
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
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("progressbar", { name: "Exporting report" })
    const fill = bar.querySelector<HTMLElement>(
      "[data-slot=progress-indicator]"
    )!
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
    await expect(getComputedStyle(fill).transitionProperty).toBe("width")
    await waitFor(() => expect(fill.getBoundingClientRect().width).toBe(96))

    await userEvent.click(advance)
    await expect(bar).toHaveAttribute("data-complete")
    await waitFor(() => expect(fill.getBoundingClientRect().width).toBe(192))
    await expect(getComputedStyle(fill).animationName).toBe("none")

    await userEvent.click(advance)
    await expect(bar).toHaveAttribute("aria-valuenow", "100")
  },
}
