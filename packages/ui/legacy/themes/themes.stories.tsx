import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { themes, type Theme } from "@athene-x/ui/themes"

function ThemeRow({ theme, testId }: { theme: Theme; testId: string }) {
  return (
    <div
      data-theme={theme === "default" ? undefined : theme}
      data-testid={testId}
      className="flex gap-2 bg-background p-4 font-sans text-foreground"
    >
      <Button>Save</Button>
      <Button variant="outline">Cancel</Button>
    </div>
  )
}

function ThemeRows({ prefix }: { prefix: string }) {
  return (
    <div className="flex flex-col gap-2">
      {themes.map((theme) => (
        <ThemeRow key={theme} theme={theme} testId={`${prefix}-${theme}`} />
      ))}
    </div>
  )
}

const meta = {
  title: "Themes",
  parameters: { layout: "fullscreen" },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function rowOf(canvasElement: HTMLElement, testId: string) {
  return within(canvasElement).getByTestId(testId)
}

function saveButtonStyle(canvasElement: HTMLElement, testId: string) {
  const row = within(rowOf(canvasElement, testId))
  return getComputedStyle(row.getByRole("button", { name: "Save" }))
}

export const ThemesLight: Story = {
  render: () => <ThemeRows prefix="light" />,
  play: async ({ canvasElement }) => {
    const editorial = saveButtonStyle(canvasElement, "light-editorial")
    await expect(editorial.borderRadius).toBe("0px")
    await expect(
      getComputedStyle(rowOf(canvasElement, "light-editorial")).fontFamily
    ).toContain("serif")

    const soft = saveButtonStyle(canvasElement, "light-soft")
    await expect(parseFloat(soft.borderRadius)).toBeGreaterThanOrEqual(12)

    const bold = saveButtonStyle(canvasElement, "light-bold")
    await expect(bold.borderTopWidth).toBe("2px")
    await expect(bold.boxShadow).not.toBe("none")

    const backgrounds = new Set(
      themes.map(
        (theme) =>
          getComputedStyle(rowOf(canvasElement, `light-${theme}`))
            .backgroundColor
      )
    )
    await expect(backgrounds.size).toBe(themes.length)
  },
}

export const DefaultTokens: Story = {
  render: () => <ThemeRows prefix="light" />,
  play: async ({ canvasElement }) => {
    const style = saveButtonStyle(canvasElement, "light-default")
    await expect(style.fontWeight).toBe("500")
    await expect(style.borderTopWidth).toBe("1px")
    // Only transparent, zero-offset shadows (no visible depth) by default.
    await expect(style.boxShadow).not.toMatch(/\) [1-9]\d*px [1-9]\d*px/)
  },
}

export const ThemesDark: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <ThemeRows prefix="light" />
      <div className="dark">
        <ThemeRows prefix="dark" />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const theme of themes) {
      const light = getComputedStyle(
        rowOf(canvasElement, `light-${theme}`)
      ).backgroundColor
      const dark = getComputedStyle(
        rowOf(canvasElement, `dark-${theme}`)
      ).backgroundColor
      await expect(dark, theme).not.toBe(light)
    }
    // Each theme uses its own dark palette, not the default one.
    const defaultDark = getComputedStyle(
      rowOf(canvasElement, "dark-default")
    ).backgroundColor
    for (const theme of themes.filter((t) => t !== "default")) {
      const dark = getComputedStyle(
        rowOf(canvasElement, `dark-${theme}`)
      ).backgroundColor
      await expect(dark, theme).not.toBe(defaultDark)
    }
  },
}

export const FocusRing: Story = {
  // `ring-2` is what `focus-visible` adds. Synthetic keyboard events don't
  // trigger :focus-visible, so the ring is applied directly, in every theme.
  render: () => (
    <div className="flex flex-col gap-2">
      {themes.map((theme) => (
        <div
          key={theme}
          data-theme={theme === "default" ? undefined : theme}
          className="bg-background p-4"
        >
          <Button className="ring-2 ring-ring/30">{theme}</Button>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const theme of themes) {
      const shadow = getComputedStyle(
        canvas.getByRole("button", { name: theme })
      ).boxShadow
      await expect(shadow, theme).toMatch(/0px 0px 0px 2px/)
    }
    // Bold draws its hard shadow alongside the ring.
    await expect(
      getComputedStyle(canvas.getByRole("button", { name: "bold" })).boxShadow
    ).toMatch(/3px 3px 0px 0px/)
  },
}

export const ClassNameOverrides: Story = {
  // Consumers' className still wins over the token-driven defaults.
  render: () => (
    <div className="flex gap-2 bg-background p-4">
      <Button className="font-semibold">Weight</Button>
      <Button className="border-0">Borderless</Button>
      <Button data-theme="bold" className="border-4">
        Thick
      </Button>
    </div>
  ),
  play: async ({ canvas }) => {
    const style = (name: string) =>
      getComputedStyle(canvas.getByRole("button", { name }))
    await expect(style("Weight").fontWeight).toBe("600")
    await expect(style("Borderless").borderTopWidth).toBe("0px")
    await expect(style("Thick").borderTopWidth).toBe("4px")
  },
}

export const BoldQuietVariants: Story = {
  // Ghost and link are meant to be quiet; the theme's hard shadow skips them.
  render: () => (
    <div data-theme="bold" className="flex gap-2 bg-background p-4">
      <Button>Solid</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="link">Link</Button>
    </div>
  ),
  play: async ({ canvas }) => {
    const shadowOf = (name: string) =>
      getComputedStyle(canvas.getByRole("button", { name })).boxShadow
    await expect(shadowOf("Solid")).toMatch(/3px 3px 0px 0px/)
    await expect(shadowOf("Ghost")).not.toMatch(/3px 3px/)
    await expect(shadowOf("Link")).not.toMatch(/3px 3px/)
  },
}

// Resolves any CSS color (oklch, oklab, rgb) to sRGB by painting a pixel.
function toRgb(color: string): [number, number, number] {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const context = canvas.getContext("2d")!
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data
  return [r!, g!, b!]
}

function luminance(color: string) {
  const [r, g, b] = toRgb(color).map((channel) => {
    const c = channel / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrast(first: string, second: string) {
  const a = luminance(first)
  const b = luminance(second)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

export const ThemesReadable: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(["light", "dark"] as const).map((mode) => (
        <div key={mode} className={mode === "dark" ? "dark" : undefined}>
          {themes.map((theme) => (
            <div
              key={theme}
              data-theme={theme === "default" ? undefined : theme}
              data-testid={`${mode}-${theme}`}
              className="flex gap-2 bg-background p-4"
            >
              <Button>Save</Button>
              <Button variant="link">Link</Button>
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const mode of ["light", "dark"]) {
      for (const theme of themes) {
        const row = rowOf(canvasElement, `${mode}-${theme}`)
        const background = getComputedStyle(row).backgroundColor
        const save = getComputedStyle(
          within(row).getByRole("button", { name: "Save" })
        )
        const link = getComputedStyle(
          within(row).getByRole("button", { name: "Link" })
        )
        const label = `${theme} ${mode}`
        await expect(
          contrast(save.color, save.backgroundColor),
          `${label} default`
        ).toBeGreaterThanOrEqual(4.5)
        await expect(
          contrast(link.color, background),
          `${label} link`
        ).toBeGreaterThanOrEqual(4.5)
      }
    }
  },
}

// next-themes and the docs put the dark class and data-theme on the same
// <html>, so a theme's dark values must apply there too, not only when the
// theme is set on an element inside .dark.
export const DarkOnDocument: Story = {
  globals: { theme: "dark" },
  beforeEach: () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = "bold"
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  },
  render: () => <Button>Save</Button>,
  play: async () => {
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    console.log(
      "DEBUG",
      html.className,
      "|",
      html.dataset.theme,
      "|",
      getComputedStyle(html).getPropertyValue("--background").trim(),
      "|",
      [...document.styleSheets]
        .flatMap((sh) => {
          try {
            return [...sh.cssRules]
              .map((r) => r.cssText)
              .filter((t) => t.includes('data-theme="bold"') && t.length < 400)
              .map((t) => t.slice(0, 80))
          } catch {
            return []
          }
        })
        .join(" || ")
    )
    // The dark background from bold.css, not its light one.
    await expect(
      getComputedStyle(html).getPropertyValue("--background").trim()
    ).toBe("oklch(0.17 0.01 100)")
  },
}
