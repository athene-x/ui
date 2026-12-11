// Proves that each Storybook and Vitest project renders its own style
// (__ATHENE_STYLE__, set by the atheneStyle plugin). The expected values are
// computed styles, never class names: Tailwind scans this file, so a class
// written here would be generated even when the style's classes are missing.
// A missing style list is caught first by atheneStyle, which throws when
// preview.css lacks its marker.
import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"

import type { StyleName } from "../../scripts/styles.ts"

const meta = { title: "Style" } satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

type Measured = ReturnType<typeof measure>

/**
 * A default and an outline Button, measured in each style at the default
 * --radius (0.625rem = 10px). Every style differs from every other in at
 * least one value.
 */
const expected: Record<StyleName, Measured> = {
  vega: {
    borderRadius: "8px",
    height: "36px",
    paddingLeft: "10px",
    fontSize: "14px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "oklch(1 0 0)",
  },
  nova: {
    borderRadius: "10px",
    height: "32px",
    paddingLeft: "10px",
    fontSize: "14px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "oklch(1 0 0)",
  },
  maia: {
    borderRadius: "26px",
    height: "36px",
    paddingLeft: "12px",
    fontSize: "14px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "oklab(0.922 0 0 / 0.3)",
  },
  lyra: {
    borderRadius: "0px",
    height: "32px",
    paddingLeft: "10px",
    fontSize: "12px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "oklch(1 0 0)",
  },
  mira: {
    borderRadius: "8px",
    height: "28px",
    paddingLeft: "8px",
    fontSize: "12px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "rgba(0, 0, 0, 0)",
  },
  luma: {
    borderRadius: "26px",
    height: "36px",
    paddingLeft: "12px",
    fontSize: "14px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "oklch(1 0 0)",
  },
  sera: {
    borderRadius: "0px",
    height: "40px",
    paddingLeft: "24px",
    fontSize: "12px",
    fontWeight: "600",
    textTransform: "uppercase",
    outlineBackground: "rgba(0, 0, 0, 0)",
  },
  rhea: {
    borderRadius: "18px",
    height: "32px",
    paddingLeft: "12px",
    fontSize: "14px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "oklch(1 0 0)",
  },
}

function measure(canvasElement: HTMLElement) {
  const [solid, outline] = [...canvasElement.querySelectorAll("button")].map(
    (button) => getComputedStyle(button)
  )
  return {
    borderRadius: solid!.borderTopLeftRadius,
    height: solid!.height,
    paddingLeft: solid!.paddingLeft,
    fontSize: solid!.fontSize,
    fontWeight: solid!.fontWeight,
    textTransform: solid!.textTransform,
    outlineBackground: outline!.backgroundColor,
  }
}

export const Button_: Story = {
  name: "Button",
  render: () => (
    <div className="flex gap-2">
      <Button>Default</Button>
      <Button variant="outline">Outline</Button>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(measure(canvasElement)).toEqual(expected[__ATHENE_STYLE__])
  },
}
