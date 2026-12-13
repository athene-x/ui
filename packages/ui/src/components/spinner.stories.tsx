import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import type * as React from "react"
import { expect } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Field, FieldLabel } from "@athene-x/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@athene-x/ui/components/input-group"
import { Spinner } from "@athene-x/ui/components/spinner"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Spinner",
  component: Spinner,
} satisfies Meta<typeof Spinner>

export default meta
type Story = StoryObj<typeof meta>

// The glyph rotates, so its bounding box changes: read the computed width.
const width = (element: Element) => parseFloat(getComputedStyle(element).width)

export const Status: Story = {
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const status = canvas.getByRole("status", { name: "Loading" })
    await expect(status.tagName).toBe("svg")
    await expect(status).toHaveAttribute("data-slot", "spinner")
    await expect(status).not.toHaveAttribute("aria-hidden")
    await expect(getComputedStyle(status).animationName).toBe("spin")
  }),
}

export const LoadingLabel: Story = {
  render: () => (
    <div className="flex gap-2">
      <Spinner loadingLabel="กำลังโหลดข้อมูลลูกค้า" />
      <Spinner loadingLabel="Saving" aria-label="From aria-label" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [own, overridden] = canvas.getAllByRole("status")
    await expect(own).toHaveAccessibleName("กำลังโหลดข้อมูลลูกค้า")
    // An aria-label wins over loadingLabel, as it does over upstream's.
    await expect(overridden).toHaveAccessibleName("From aria-label")
    await expect(own).not.toHaveAttribute("loadingLabel")
  }),
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Spinner size="sm" />
      <Spinner />
      <Spinner size="lg" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const spinners = canvas.getAllByRole("status")
    await expect(spinners.map(width)).toEqual([14, 16, 24])
    for (const spinner of spinners) {
      await expect(spinner).not.toHaveAttribute("data-size")
      await expect(spinner).not.toHaveAttribute("size")
    }
  }),
}

export const Decorative: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Button disabled>
        <Spinner decorative size="sm" data-testid="decorative" />
        Saving changes
      </Button>
      <output data-testid="announcer">
        <Spinner
          decorative
          role="progressbar"
          aria-label="ignored"
          data-testid="overridden"
        />
        Uploading
      </output>
      <Spinner loadingLabel="Announced" data-testid="announced" />
      <Spinner role="progressbar" aria-label="Kept" data-testid="kept" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const control = canvas.getByRole("button", { name: "Saving changes" })
    await expect(control).toBeDisabled()
    // The same query finds the one spinner that is not decorative.
    const announced = canvas.getByRole("status", { name: "Announced" })
    await expect(announced).toBe(canvas.getByTestId("announced"))
    await expect(canvas.getAllByRole("status")).toEqual([
      canvas.getByTestId("announcer"),
      announced,
    ])
    // decorative wins over a role or aria-label the caller passes.
    // Hidden elements too; the same query finds the spinner that keeps it.
    await expect(canvas.getAllByRole("progressbar", { hidden: true })).toEqual([
      canvas.getByTestId("kept"),
    ])
    for (const id of ["decorative", "overridden"]) {
      const spinner = canvas.getByTestId(id)
      await expect(spinner).toHaveAttribute("aria-hidden", "true")
      await expect(spinner).not.toHaveAttribute("role")
      await expect(spinner).not.toHaveAttribute("aria-label")
      await expect(spinner).not.toHaveAttribute("decorative")
    }
    await expect(announced).not.toHaveAttribute("aria-hidden")
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="grid justify-items-start gap-3">
      {(["sm", "default", "lg"] as const).map((size) => (
        <div key={size} className="flex items-center gap-3">
          <Spinner size={size} />
          <Spinner size={size} className="text-primary" />
          <p className="flex items-center gap-2 text-sm">
            <Spinner size={size} decorative />
            {size}
          </p>
        </div>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: spinner Spinner
function UpstreamSpinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <IconPlaceholder
      lucide="Loader2Icon"
      tabler="IconLoader"
      hugeicons="Loading03Icon"
      phosphor="SpinnerIcon"
      remixicon="RiLoaderLine"
      data-slot="spinner"
      role="status"
      aria-label="Loading"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  )
}
// end upstream-replica

/** With upstream's props only, the DOM and look are upstream's. */
export const SpinnerMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      {[Spinner, UpstreamSpinner].map((Loader, index) => (
        <div
          key={index}
          data-testid={index ? "theirs" : "ours"}
          className="grid w-64 justify-items-start gap-2"
        >
          <Loader />
          <Loader className="size-8" aria-label="Saving" />
          <Button variant="outline">
            <Loader data-icon="inline-start" />
            Saving
          </Button>
          <Field>
            <FieldLabel htmlFor={`search-${index}`}>Search</FieldLabel>
            <InputGroup>
              <InputGroupInput id={`search-${index}`} />
              <InputGroupAddon>
                <Loader />
              </InputGroupAddon>
            </InputGroup>
          </Field>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    const spinners = (root: HTMLElement) => [
      ...root.querySelectorAll("[data-slot=spinner]"),
    ]
    // The angle depends on when it is read; stop it in both.
    for (const spinner of [...spinners(ours), ...spinners(theirs)]) {
      await expect(getComputedStyle(spinner).animationName).toBe("spin")
      for (const animation of spinner.getAnimations()) {
        animation.pause()
        animation.currentTime = 0
      }
    }
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    const attributes = (root: HTMLElement) =>
      spinners(root).map((spinner) =>
        [...spinner.attributes].map(({ name, value }) => `${name}=${value}`)
      )
    await expect(attributes(ours)).toEqual(attributes(theirs))
  },
}

/** In every style, the sizes hold and the caller's `className` beats them. */
export const SpinnerSizeInEveryStyle: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <UpstreamSpinner data-testid="replica" />
      <Spinner data-testid="bare" />
      <Spinner data-testid="default" size="default" />
      <Spinner data-testid="sm" size="sm" />
      <Spinner data-testid="lg" size="lg" />
      <Spinner data-testid="caller-sm" size="sm" className="size-8" />
      <Spinner data-testid="caller-lg" size="lg" className="size-8" />
    </div>
  ),
  play: async ({ canvas }) => {
    const size = (id: string) => {
      const style = getComputedStyle(canvas.getByTestId(id))
      return [parseFloat(style.width), parseFloat(style.height)]
    }
    await expect(size("replica")).toEqual([16, 16])
    await expect(size("bare")).toEqual(size("replica"))
    await expect(size("default")).toEqual(size("replica"))
    await expect(size("sm")).toEqual([14, 14])
    await expect(size("lg")).toEqual([24, 24])
    await expect(size("caller-sm")).toEqual([32, 32])
    await expect(size("caller-lg")).toEqual([32, 32])
  },
}
