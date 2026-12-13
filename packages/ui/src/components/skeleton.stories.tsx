import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import { useState } from "react"
import type * as React from "react"
import { expect, userEvent, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import { Skeleton } from "@athene-x/ui/components/skeleton"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Skeleton",
  component: Skeleton,
} satisfies Meta<typeof Skeleton>

export default meta
type Story = StoryObj<typeof meta>

const skeletons = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>("[data-slot=skeleton]"),
]

const size = (element: HTMLElement) => {
  const { width, height } = element.getBoundingClientRect()
  return [width, height]
}

export const Shapes: Story = {
  render: () => (
    <div className="grid w-32 gap-2">
      <Skeleton shape="circle" />
      <Skeleton shape="text" className="w-3/4" />
      <Skeleton shape="block" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    const [circle, text, block] = skeletons(canvasElement)
    await expect(size(circle!)).toEqual([40, 40])
    await expect(size(text!)).toEqual([96, 16])
    await expect(size(block!)).toEqual([128, 80])
    for (const placeholder of [circle!, text!, block!]) {
      await expect(getComputedStyle(placeholder).borderRadius).not.toBe("0px")
      await expect(getComputedStyle(placeholder).animationName).toBe("pulse")
      await expect(placeholder).not.toHaveAttribute("shape")
      await expect(placeholder).not.toHaveAttribute("aria-hidden")
    }
  }),
}

export const Paragraph: Story = {
  render: () => (
    <div aria-busy="true" className="grid w-64 gap-2">
      <Skeleton shape="text" className="h-5 w-1/2" />
      <Skeleton shape="text" />
      <Skeleton shape="text" />
      <Skeleton shape="text" className="w-2/3" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    const lines = skeletons(canvasElement)
    const widths = lines.map((line) => line.getBoundingClientRect().width)
    await expect(widths.slice(0, 3)).toEqual([128, 256, 256])
    await expect(widths[3]).toBeCloseTo(256 * (2 / 3), 0)
    await expect(
      lines.map((line) => line.getBoundingClientRect().height)
    ).toEqual([20, 16, 16, 16])
    await expect(
      new Set(lines.map((line) => getComputedStyle(line).borderRadius))
    ).toEqual(new Set([getComputedStyle(lines[0]!).borderRadius]))
    await expect(getComputedStyle(lines[0]!).borderRadius).not.toBe("0px")
    await expect(
      lines[1]!.getBoundingClientRect().top -
        lines[0]!.getBoundingClientRect().bottom
    ).toBe(8)
  }),
}

/** A shape sets no max width and can shrink: cap or pin it with a class. */
export const Narrow: Story = {
  render: () => (
    <div aria-busy="true" className="w-32 space-y-2">
      <Skeleton
        shape="block"
        className="w-64 max-w-full"
        data-testid="capped"
      />
      <div className="flex items-center gap-2">
        <Skeleton shape="circle" className="shrink-0" data-testid="circle" />
        <Skeleton shape="text" className="w-auto min-w-0 flex-1" />
        <Skeleton shape="circle" className="size-6 shrink-0" />
      </div>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(
      canvas.getByTestId("capped").getBoundingClientRect().width
    ).toBe(128)
    // The pinned circles keep their size; the text takes what is left.
    const circle = canvas.getByTestId("circle")
    await expect(size(circle)).toEqual([40, 40])
    await expect(circle.nextElementSibling!.getBoundingClientRect().width).toBe(
      128 - 40 - 24 - 16
    )
  }),
}

function CustomerCard({ loadingLabel }: { loadingLabel: string }) {
  return (
    <Card aria-busy="true" className="w-72">
      <output className="sr-only">{loadingLabel}</output>
      <CardHeader className="flex items-center gap-3">
        <Skeleton shape="circle" className="shrink-0" />
        <div className="grid min-w-0 flex-1 gap-2">
          <Skeleton shape="text" className="h-5 w-2/3" />
          <Skeleton shape="text" className="w-1/2" />
        </div>
      </CardHeader>
      <CardContent className="grid gap-2">
        <Skeleton shape="text" />
        <Skeleton shape="text" />
        <Skeleton shape="text" className="w-3/4" />
      </CardContent>
      <CardFooter>
        <Skeleton className="h-9 w-24" />
      </CardFooter>
    </Card>
  )
}

export const SwapsForContent: Story = {
  render: function Example() {
    const [loaded, setLoaded] = useState(false)
    return (
      <div className="grid w-72 gap-4">
        {loaded ? (
          <Card className="w-72">
            <CardHeader>
              <CardTitle>Acme Co.</CardTitle>
              <CardDescription>Customer since 2024</CardDescription>
            </CardHeader>
            <CardContent>Three open invoices.</CardContent>
          </Card>
        ) : (
          <CustomerCard loadingLabel="Loading customer" />
        )}
        <Button variant="outline" onClick={() => setLoaded(true)}>
          Finish loading
        </Button>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Loading customer"
    )
    await userEvent.click(
      canvas.getByRole("button", { name: "Finish loading" })
    )
    const card = canvasElement.querySelector("[data-slot=card]")!
    await expect(canvas.queryByRole("status")).toBeNull()
    await expect(card).not.toHaveAttribute("aria-busy")
    await expect(card.querySelector("[data-slot=skeleton]")).toBeNull()
    await expect(
      within(card as HTMLElement).getByText("Acme Co.")
    ).toBeVisible()
  }),
}

export const Render: Story = {
  render: () => (
    <div className="w-40">
      <Skeleton
        shape="text"
        title="from the part"
        className="block w-24"
        style={{ letterSpacing: "2px", margin: 4 }}
        render={
          <span
            id="name-placeholder"
            title="from render"
            className="h-6"
            style={{ margin: 0 }}
          />
        }
      />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    const [placeholder] = skeletons(canvasElement)
    await expect(placeholder!.tagName).toBe("SPAN")
    await expect(placeholder).toHaveAttribute("id", "name-placeholder")
    await expect(placeholder).toHaveAttribute("title", "from render")
    await expect(placeholder).toHaveClass("bg-muted", "animate-pulse")
    // Styles merge; the render element's wins where both set one.
    await expect(placeholder!.style.margin).toBe("0px")
    await expect(placeholder!.style.letterSpacing).toBe("2px")
    // The render element's class wins over the shape's height.
    await expect(size(placeholder!)).toEqual([96, 24])
  }),
}

/** In every style, a shape beats `cn-skeleton` and `className` beats both. */
export const SkeletonShapeInEveryStyle: Story = {
  render: () => (
    <div className="grid w-40 gap-2">
      <Skeleton data-testid="bare" className="h-4" />
      <Skeleton data-testid="block" shape="block" />
      <Skeleton data-testid="text" shape="text" />
      <Skeleton data-testid="circle" shape="circle" />
      <Skeleton
        data-testid="own"
        shape="circle"
        className="size-6 rounded-none"
      />
      <Skeleton data-testid="own-text" shape="text" className="h-8 w-20" />
      <Skeleton data-testid="own-size" shape="circle" className="h-8 w-20" />
      <div data-testid="rounded-sm" className="rounded-sm" />
      <div data-testid="rounded-full" className="rounded-full" />
    </div>
  ),
  play: async ({ canvas }) => {
    const radius = (id: string) =>
      getComputedStyle(canvas.getByTestId(id)).borderTopLeftRadius
    await expect(radius("block")).toBe(radius("bare"))
    await expect(radius("text")).toBe(radius("rounded-sm"))
    await expect(radius("circle")).toBe(radius("rounded-full"))
    await expect(radius("own")).toBe("0px")
    await expect(size(canvas.getByTestId("block"))).toEqual([160, 80])
    await expect(size(canvas.getByTestId("text"))).toEqual([160, 16])
    await expect(size(canvas.getByTestId("circle"))).toEqual([40, 40])
    await expect(size(canvas.getByTestId("own"))).toEqual([24, 24])
    await expect(size(canvas.getByTestId("own-text"))).toEqual([80, 32])
    await expect(size(canvas.getByTestId("own-size"))).toEqual([80, 32])
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      <Skeleton className="h-4" />
      <Skeleton shape="block" />
      <Skeleton shape="text" />
      <Skeleton shape="circle" />
      <Skeleton shape="circle" className="size-6" />
      <Skeleton shape="text" render={<span className="block" />} />
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: skeleton Skeleton
function UpstreamSkeleton({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("cn-skeleton animate-pulse", className)}
      {...props}
    />
  )
}
// end upstream-replica

/** With upstream's props only, the DOM and look are upstream's. */
export const SkeletonMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[Skeleton, UpstreamSkeleton].map((Placeholder, index) => (
        <div
          key={index}
          data-testid={index ? "theirs" : "ours"}
          className="grid w-64 gap-2"
        >
          {/* No size of our own: a bare one is as tall as upstream's. */}
          <Placeholder />
          <Placeholder className="h-4 w-3/4" />
          <div className="flex items-center gap-4">
            <Placeholder className="size-10 shrink-0 rounded-full" />
            <Placeholder className="h-4" />
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    // The pulse's opacity depends on when it is read; stop it in both.
    for (const placeholder of [...skeletons(ours), ...skeletons(theirs)]) {
      await expect(getComputedStyle(placeholder).animationName).toBe("pulse")
      for (const animation of placeholder.getAnimations()) {
        animation.pause()
        animation.currentTime = 0
      }
    }
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    await expect(
      skeletons(ours).map((part) => new Set(part.getAttributeNames()))
    ).toEqual(
      skeletons(theirs).map((part) => new Set(part.getAttributeNames()))
    )
  },
}
