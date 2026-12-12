import { Slider as SliderPrimitive } from "@base-ui/react/slider"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { expect, fn, userEvent } from "storybook/test"

import { Field, FieldLabel } from "@athene-x/ui/components/field"
import { Slider } from "@athene-x/ui/components/slider"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Slider",
  component: Slider,
} satisfies Meta<typeof Slider>

export default meta
type Story = StoryObj<typeof meta>

export const Single: Story = {
  args: { min: 10, max: 90, step: 10, defaultValue: 50, valueLabel: "Timeout" },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const thumb = canvas.getByRole("slider", { name: "Timeout" })
    await expect(thumb).toHaveValue("50")
    await userEvent.tab()
    await expect(thumb).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(thumb).toHaveValue("60")
  }),
}

// A number is one thumb. Upstream's makes two from [min, max], both reading
// the one value (a11y fix, spec 6.4).
export const NumberValueRendersOneThumb: Story = {
  render: () => (
    <div className="grid max-w-xs gap-6">
      <Slider defaultValue={50} valueLabel="Default value" />
      <Slider value={30} valueLabel="Value" />
      <Field name="bare">
        <FieldLabel>Bare</FieldLabel>
        <Slider />
      </Field>
      <Slider valueLabel="Volume" />
      <Slider defaultValue={[20, 60]} minimumLabel="From" maximumLabel="To" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const thumbs = canvas.getAllByRole("slider")
    await expect(thumbs.map((thumb) => thumb.getAttribute("aria-valuenow")))
      // One thumb for each number and for no value, and the array's two as
      // upstream's.
      .toEqual(["50", "30", "0", "0", "20", "60"])
    await expect(canvas.getByRole("slider", { name: "Bare" })).toBeVisible()
    await expect(canvas.getByRole("slider", { name: "Volume" })).toHaveValue(
      "0"
    )
    await expect(
      canvas.getByRole("slider", { name: "Default value" })
    ).toHaveValue("50")
  }),
}

export const RangeInField: Story = {
  render: () => (
    <Field name="price" className="max-w-xs">
      <FieldLabel>ช่วงราคา</FieldLabel>
      <Slider
        defaultValue={[20, 60]}
        minimumLabel="ราคาต่ำสุด"
        maximumLabel="ราคาสูงสุด"
      />
    </Field>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByRole("slider")).toHaveLength(2)
    await expect(canvas.getByRole("slider", { name: "ราคาต่ำสุด" })).toHaveValue(
      "20"
    )
    await expect(canvas.getByRole("slider", { name: "ราคาสูงสุด" })).toHaveValue(
      "60"
    )
    // The root is Base UI's group, named by the field's label.
    await expect(canvas.getByRole("group", { name: "ช่วงราคา" })).toBe(
      canvasElement.querySelector("[data-slot=slider]")
    )
  }),
}

export const Range: Story = {
  args: {
    defaultValue: [20, 60],
    minimumLabel: "ราคาต่ำสุด",
    maximumLabel: "ราคาสูงสุด",
    minStepsBetweenValues: 2,
    step: 5,
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const min = canvas.getByRole("slider", { name: "ราคาต่ำสุด" })
    const max = canvas.getByRole("slider", { name: "ราคาสูงสุด" })
    await userEvent.tab()
    await expect(min).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(min).toHaveValue("25")
    await expect(max).toHaveValue("60")
    await userEvent.tab()
    await expect(max).toHaveFocus()
  }),
}

export const FieldLabelNamesThumb: Story = {
  render: () => (
    <Field name="speed">
      <FieldLabel>Playback speed</FieldLabel>
      <Slider min={0.5} max={2} step={0.5} defaultValue={1} />
    </Field>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const slider = canvas.getByRole("slider", { name: "Playback speed" })
    await expect(canvas.getAllByRole("slider")).toHaveLength(1)
    await expect(slider).toHaveValue("1")
    await userEvent.tab()
    await expect(slider).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(slider).toHaveValue("1.5")
  }),
}

export const Vertical: Story = {
  args: {
    orientation: "vertical",
    valueLabel: "Volume",
    defaultValue: 30,
    disabled: true,
  },
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const thumb = canvas.getByRole("slider", { name: "Volume" })
    await expect(thumb).toBeDisabled()
    await expect(thumb).toHaveAttribute("aria-orientation", "vertical")
    const control = canvasElement.querySelector("[data-slot=slider]")!
    // nova: cn-slider's data-vertical:min-h-40.
    await expect(control.getBoundingClientRect().height).toBe(160)
  }),
}

export const Keyboard: Story = {
  args: {
    defaultValue: 50,
    step: 5,
    largeStep: 20,
    valueLabel: "Brightness",
    onValueChange: fn(),
    onValueCommitted: fn(),
  },
  play: referencePlay<Story["play"]>(
    async ({ args, canvas, canvasElement }) => {
      const thumb = canvas.getByRole("slider", { name: "Brightness" })
      // A single slider is named on its thumb, not on the root.
      await expect(
        canvasElement.querySelector("[data-slot=slider]")
      ).not.toHaveAttribute("aria-label")
      await userEvent.tab()
      await userEvent.keyboard("{End}")
      await expect(thumb).toHaveValue("100")
      await expect(args.onValueChange).toHaveBeenLastCalledWith(
        100,
        expect.anything()
      )
      await userEvent.keyboard("{ArrowRight}")
      await expect(args.onValueChange).toHaveBeenCalledTimes(1)
      await userEvent.keyboard("{Home}")
      await expect(thumb).toHaveValue("0")
      await userEvent.keyboard("{PageUp}")
      await expect(thumb).toHaveValue("20")
      await userEvent.keyboard("{ArrowLeft}")
      await expect(thumb).toHaveValue("15")
      await expect(args.onValueChange).toHaveBeenLastCalledWith(
        15,
        expect.anything()
      )
      await expect(args.onValueCommitted).toHaveBeenLastCalledWith(
        15,
        expect.anything()
      )
    }
  ),
}

export const Controlled: Story = {
  render: function ControlledExample() {
    const [value, setValue] = React.useState(40)
    return (
      <div className="grid max-w-xs gap-2">
        <Slider
          valueLabel="Zoom"
          min={20}
          max={60}
          step={10}
          value={value}
          // Never lets the value go past 50.
          onValueChange={(next) => setValue(Math.min(next as number, 50))}
        />
        <p>Zoom: {value}%</p>
        <button type="button" onClick={() => setValue(20)}>
          Reset zoom
        </button>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const thumb = canvas.getByRole("slider", { name: "Zoom" })
    await userEvent.tab()
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}")
    await expect(thumb).toHaveValue("50")
    await expect(canvas.getByText("Zoom: 50%")).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "Reset zoom" }))
    await expect(thumb).toHaveValue("20")
    await expect(thumb).toHaveAttribute("min", "20")
  }),
}

export const ManyThumbs: Story = {
  render: () => (
    <div className="grid max-w-xs gap-6">
      <Slider valueLabel="Breakpoint" defaultValue={[10, 50, 90]} />
      <Slider
        defaultValue={[30, 70]}
        getAriaLabel={(index) => ["Warning level", "Critical level"][index]!}
        getAriaValueText={(value) => `${value}%`}
        disabled
      />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    // Past two thumbs, minimum and maximum no longer describe them.
    await expect(
      canvas
        .getAllByRole("slider", { name: /Breakpoint/ })
        .map((thumb) => thumb.getAttribute("aria-label"))
    ).toEqual(["Breakpoint 1", "Breakpoint 2", "Breakpoint 3"])
    const second = canvas.getByRole("slider", { name: "Breakpoint 2" })
    await userEvent.tab()
    await userEvent.tab()
    await expect(second).toHaveFocus()
    await userEvent.keyboard("{ArrowLeft}")
    await expect(second).toHaveValue("49")

    const warning = canvas.getByRole("slider", { name: "Warning level" })
    await expect(warning).toBeDisabled()
    await expect(warning).toHaveAttribute("aria-valuetext", "30%")
    await expect(
      canvas.getByRole("slider", { name: "Critical level" })
    ).toHaveValue("70")
    await userEvent.tab()
    await expect(warning).not.toHaveFocus()
  }),
}

// Upstream's slider, copied from its slider.tsx (scripts/replicas.test.ts
// keeps the copy equal), to compare with.
// upstream-replica: slider Slider
function UpstreamSlider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  ...props
}: SliderPrimitive.Root.Props) {
  const _values = Array.isArray(value)
    ? value
    : Array.isArray(defaultValue)
      ? defaultValue
      : [min, max]

  return (
    <SliderPrimitive.Root
      className={cn("data-horizontal:w-full data-vertical:h-full", className)}
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="edge"
      {...props}
    >
      <SliderPrimitive.Control className="cn-slider relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:w-auto data-vertical:flex-col">
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="cn-slider-track relative grow overflow-hidden select-none"
        >
          <SliderPrimitive.Indicator
            data-slot="slider-range"
            className="cn-slider-range select-none data-horizontal:h-full data-vertical:w-full"
          />
        </SliderPrimitive.Track>
        {Array.from({ length: _values.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            className="cn-slider-thumb block shrink-0 select-none disabled:pointer-events-none disabled:opacity-50"
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}
// end upstream-replica

// Upstream's thumbs have no name of their own, so each pair sits in a field
// whose label names them (axe checks every style).
function Labelled({ children }: { children: React.ReactNode }) {
  return (
    <Field name="level" className="w-full">
      <FieldLabel>Level</FieldLabel>
      {children}
    </Field>
  )
}

// Arrays only: a number is the one place we differ (NumberValueRendersOneThumb).
const upstreamCases = [
  { name: "one", props: { defaultValue: [50] } },
  { name: "range", props: { defaultValue: [20, 60], step: 5 } },
  { name: "three", props: { defaultValue: [10, 50, 90] } },
  { name: "controlled", props: { value: [30] } },
  { name: "disabled", props: { defaultValue: [40], disabled: true } },
  {
    name: "vertical",
    props: { defaultValue: [40], orientation: "vertical" as const },
  },
  {
    name: "labelled root",
    props: { defaultValue: [40], "aria-label": "Root" },
  },
] satisfies { name: string; props: SliderPrimitive.Root.Props }[]

/**
 * Runs in every style. With upstream's props only (and an array for the
 * value), Slider renders as upstream's: the same elements with the same
 * classes and attributes, and the same computed style and box.
 */
export const SliderMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {upstreamCases.map(({ name, props }, index) => (
        <div
          key={name}
          className="grid grid-cols-[14rem_14rem] items-start gap-4"
        >
          <div data-testid={`ours-${index}`} className="flex">
            <Labelled>
              <Slider {...props} />
            </Labelled>
          </div>
          <div data-testid={`upstream-${index}`} className="flex">
            <Labelled>
              <UpstreamSlider {...props} />
            </Labelled>
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const byId = (id: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-testid=${id}]`)!
    for (const [index, { name }] of upstreamCases.entries()) {
      const ours = byId(`ours-${index}`)
      const theirs = byId(`upstream-${index}`)
      const markup = (element: HTMLElement) =>
        [element, ...element.querySelectorAll("*")].map((part) => [
          part.tagName,
          part.getAttribute("class"),
          new Set(
            part
              .getAttributeNames()
              .filter(
                (attribute) => !/^(id|for|aria-labelledby)$/.test(attribute)
              )
          ),
        ])
      await expect(markup(ours), name).toEqual(markup(theirs))
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

/**
 * Runs in every style. `lg` makes the thumb two spacing steps (8px) and the
 * track half a step (2px) larger than the default, in a vertical slider too;
 * the default is upstream's size. A class on the root reaches the root;
 * without `lg`, a thumb selector class on the root sizes the thumb. SIZE_RULES
 * checks the classes in scripts/style.test.ts; the thumb of `luma` is not
 * square, so this story asserts the sizes the browser computes.
 */
export const SliderSizeInEveryStyle: Story = {
  render: () => (
    <div className="flex items-start gap-6">
      <div className="grid w-48 gap-4">
        <Slider defaultValue={[50]} valueLabel="default" />
        <div data-testid="upstream">
          <Labelled>
            <UpstreamSlider defaultValue={[50]} />
          </Labelled>
        </div>
        <Slider defaultValue={[50]} size="lg" valueLabel="lg" />
        <Slider
          defaultValue={[50]}
          size="lg"
          valueLabel="caller"
          className="max-w-32"
        />
        <Slider
          defaultValue={[50]}
          valueLabel="hatch"
          className="[&_[data-slot=slider-thumb]]:size-10"
        />
      </div>
      <div className="flex gap-6">
        <Slider
          defaultValue={[50]}
          orientation="vertical"
          valueLabel="vertical"
        />
        <Slider
          defaultValue={[50]}
          orientation="vertical"
          size="lg"
          valueLabel="vertical lg"
        />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const part = (name: string, slot: "thumb" | "track") =>
      canvas
        .getByRole("slider", { name })
        .closest("[data-slot=slider]")!
        .querySelector(`[data-slot=slider-${slot}]`)!
        .getBoundingClientRect()
    const thumb = (name: string) => part(name, "thumb")
    const track = (name: string) => part(name, "track")

    // Horizontal: 8px more thumb, 2px more track.
    await expect(thumb("lg").width).toBe(thumb("default").width + 8)
    await expect(thumb("lg").height).toBe(thumb("default").height + 8)
    await expect(track("lg").height).toBe(track("default").height + 2)
    // No prop is upstream's size.
    await expect(thumb("default").width).toBe(
      canvas
        .getByTestId("upstream")
        .querySelector("[data-slot=slider-thumb]")!
        .getBoundingClientRect().width
    )
    // Vertical: the thumb turns with it, the track thickness is its width.
    await expect(thumb("vertical lg").width).toBe(thumb("vertical").width + 8)
    await expect(thumb("vertical lg").height).toBe(thumb("vertical").height + 8)
    await expect(track("vertical lg").width).toBe(track("vertical").width + 2)
    // Without `lg`, a selector class on the root sizes the thumb. With `lg`
    // it is a tie with the control's rule that the utility order decides
    // (the caller won in seven styles and lost in luma), so it is not asserted.
    await expect(thumb("hatch").width).toBe(40)
    await expect(thumb("hatch").height).toBe(40)
    // A class on the root reaches the root; upstream's own
    // data-horizontal:w-full beats a plain w-*, so this one caps it.
    await expect(
      canvas
        .getByRole("slider", { name: "caller" })
        .closest("[data-slot=slider]")!
        .getBoundingClientRect().width
    ).toBe(128)
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-64 gap-6">
      {(["default", "lg"] as const).map((size) => (
        <React.Fragment key={size}>
          <Slider size={size} defaultValue={50} valueLabel={`${size} one`} />
          <Slider
            size={size}
            defaultValue={[20, 60]}
            minimumLabel={`${size} min`}
            maximumLabel={`${size} max`}
          />
          <Slider
            size={size}
            defaultValue={[10, 50, 90]}
            valueLabel={`${size} many`}
          />
          <Slider
            size={size}
            defaultValue={50}
            valueLabel={`${size} disabled`}
            disabled
          />
          <div className="flex h-44">
            <Slider
              size={size}
              defaultValue={50}
              orientation="vertical"
              valueLabel={`${size} vertical`}
            />
          </div>
        </React.Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
