import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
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

const meta = {
  title: "Components/Skeleton",
  component: Skeleton,
} satisfies Meta<typeof Skeleton>

export default meta
type Story = StoryObj<typeof meta>

export const Shapes: Story = {
  render: () => (
    <div className="grid w-32 gap-2">
      <Skeleton variant="circle" />
      <Skeleton variant="text" className="w-3/4" />
      <Skeleton />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [circle, text, block] = [
      ...canvasElement.querySelectorAll("[data-slot=skeleton]"),
    ]
    await expect(circle!.getBoundingClientRect().width).toBe(40)
    await expect(getComputedStyle(circle!).borderRadius).not.toBe("0px")
    await expect(text!.getBoundingClientRect().height).toBe(16)
    await expect(text!.getBoundingClientRect().width).toBe(96)
    await expect(block!.getBoundingClientRect().height).toBe(80)
  },
}

export const Paragraph: Story = {
  render: () => (
    <div aria-busy="true" className="grid w-64 gap-2">
      <Skeleton variant="text" className="h-5 w-1/2" />
      <Skeleton variant="text" />
      <Skeleton variant="text" />
      <Skeleton variant="text" className="w-2/3" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const lines = [...canvasElement.querySelectorAll("[data-slot=skeleton]")]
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
  },
}

export const Loading: Story = {
  render: () => (
    <div>
      <output>Loading customer details</output>
      <div aria-busy="true" className="flex w-32 items-center gap-2">
        <Skeleton variant="circle" className="size-8" />
        <Skeleton variant="text" className="w-auto min-w-0 flex-1" />
      </div>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Loading customer details"
    )
    for (const placeholder of canvasElement.querySelectorAll(
      "[data-slot=skeleton]"
    )) {
      await expect(placeholder).toHaveAttribute("aria-hidden", "true")
      await expect(getComputedStyle(placeholder).animationName).toBe("pulse")
      await expect(placeholder).toHaveClass("motion-safe:animate-pulse")
    }
  },
}

function* styleRules(rules: CSSRuleList): Generator<CSSRule> {
  for (const rule of rules) {
    yield rule
    if ("cssRules" in rule && rule.cssRules instanceof CSSRuleList) {
      yield* styleRules(rule.cssRules)
    }
  }
}

export const ReducedMotion: Story = {
  render: () => (
    <div aria-busy="true" className="w-40">
      <Skeleton variant="text" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const placeholder = canvasElement.querySelector("[data-slot=skeleton]")!
    await expect(placeholder).toHaveClass("motion-safe:animate-pulse")
    await expect(placeholder).not.toHaveClass("animate-pulse")
    // The test browser prefers motion, so inspect the stylesheet: every rule
    // that animates the pulse must sit under a reduced-motion media guard.
    const animating: CSSStyleRule[] = []
    for (const sheet of document.styleSheets) {
      for (const rule of styleRules(sheet.cssRules)) {
        if (
          rule instanceof CSSStyleRule &&
          rule.selectorText.includes("motion-safe\\:animate-pulse") &&
          rule.style.animation !== ""
        ) {
          animating.push(rule)
        }
      }
    }
    await expect(animating.length).toBeGreaterThan(0)
    for (const rule of animating) {
      let parent = rule.parentRule
      while (parent && !(parent instanceof CSSMediaRule)) {
        parent = parent.parentRule
      }
      await expect(parent).toBeInstanceOf(CSSMediaRule)
      await expect((parent as CSSMediaRule).conditionText).toBe(
        "(prefers-reduced-motion: no-preference)"
      )
    }
    await expect(
      window.matchMedia("(prefers-reduced-motion: no-preference)").matches
    ).toBe(true)
    await expect(getComputedStyle(placeholder).animationName).toBe("pulse")
  },
}

export const Narrow: Story = {
  render: () => (
    <div aria-busy="true" className="w-32 space-y-2">
      <Skeleton className="w-64" data-testid="capped" />
      <div className="flex items-center gap-2">
        <Skeleton variant="circle" data-testid="circle" />
        <Skeleton variant="text" className="w-auto min-w-0 flex-1" />
        <Skeleton variant="circle" className="size-6" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    // A placeholder wider than its container is capped by max-w-full.
    await expect(
      canvas.getByTestId("capped").getBoundingClientRect().width
    ).toBe(128)
    // Circles keep their size when the row is squeezed; the text gives way.
    const circle = canvas.getByTestId("circle").getBoundingClientRect()
    await expect(circle.width).toBe(40)
    await expect(circle.height).toBe(40)
    const text = canvas
      .getByTestId("circle")
      .nextElementSibling!.getBoundingClientRect()
    await expect(text.width).toBe(128 - 40 - 24 - 16)
  },
}

function CustomerCard({ loadingLabel }: { loadingLabel: string }) {
  return (
    <Card aria-busy="true" className="w-72">
      <output className="sr-only">{loadingLabel}</output>
      <CardHeader className="flex items-center gap-3">
        <Skeleton variant="circle" />
        <div className="grid min-w-0 flex-1 gap-2">
          <Skeleton variant="text" className="h-5 w-2/3" />
          <Skeleton variant="text" className="w-1/2" />
        </div>
      </CardHeader>
      <CardContent className="grid gap-2">
        <Skeleton variant="text" />
        <Skeleton variant="text" />
        <Skeleton variant="text" className="w-3/4" />
      </CardContent>
      <CardFooter>
        <Skeleton className="h-9 w-24" />
      </CardFooter>
    </Card>
  )
}

export const CardPlaceholder: Story = {
  render: () => <CustomerCard loadingLabel="กำลังโหลดข้อมูลลูกค้า" />,
  play: async ({ canvas, canvasElement }) => {
    const card = canvasElement.querySelector("[data-slot=card]")!
    await expect(card).toHaveAttribute("aria-busy", "true")
    const status = canvas.getByRole("status")
    await expect(status).toHaveTextContent("กำลังโหลดข้อมูลลูกค้า")
    await expect(status).toHaveClass("sr-only")
    const placeholders = [...card.querySelectorAll("[data-slot=skeleton]")]
    await expect(placeholders).toHaveLength(7)
    for (const placeholder of placeholders) {
      await expect(placeholder).toHaveAttribute("aria-hidden", "true")
    }
    // Lines in the body span the card's padded width (288 - 2 * 24 - 2).
    const [bodyLine] = [
      ...card.querySelectorAll("[data-slot=card-content] [data-slot=skeleton]"),
    ]
    await expect(bodyLine!.getBoundingClientRect().width).toBe(238)
    // The action placeholder lines up with the default Button height.
    const action = placeholders.at(-1)!
    await expect(action.getBoundingClientRect().height).toBe(36)
  },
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
  play: async ({ canvas, canvasElement }) => {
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
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  args: { render: <span className="h-6" /> },
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="w-16 bg-background p-2">
          <Skeleton {...args} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const placeholders = [
      ...canvasElement.querySelectorAll("[data-slot=skeleton]"),
    ]
    for (const placeholder of placeholders) {
      await expect(placeholder.tagName).toBe("SPAN")
      await expect(placeholder.getBoundingClientRect().height).toBe(24)
      await expect(placeholder.getBoundingClientRect().width).toBe(48)
    }
    await expect(
      new Set(
        placeholders.map((line) => getComputedStyle(line).backgroundColor)
      ).size
    ).toBe(3)
  },
}

export const LightThemes: Story = {
  ...Themed,
  globals: { theme: "light" },
  play: async ({ canvasElement }) => {
    await expect(document.documentElement).not.toHaveClass("dark")
    const placeholders = [
      ...canvasElement.querySelectorAll("[data-slot=skeleton]"),
    ]
    for (const placeholder of placeholders) {
      const style = getComputedStyle(placeholder)
      // The placeholder must read as a shape against each theme's background.
      await expect(style.backgroundColor).not.toBe(
        getComputedStyle(placeholder.parentElement!).backgroundColor
      )
      await expect(style.backgroundColor).not.toBe("rgba(0, 0, 0, 0)")
    }
  },
}

export const CustomElement: Story = {
  args: {
    variant: "text",
    className: "w-24",
    render: <span id="name-placeholder" className="h-6" />,
  },
  play: async ({ canvasElement }) => {
    const placeholder = canvasElement.querySelector("[data-slot=skeleton]")!
    await expect(placeholder.tagName).toBe("SPAN")
    await expect(placeholder).toHaveAttribute("id", "name-placeholder")
    await expect(placeholder).toHaveAttribute("aria-hidden", "true")
    // The render element's class wins over the variant's height.
    const size = placeholder.getBoundingClientRect()
    await expect([size.width, size.height]).toEqual([96, 24])
  },
}
