import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, spyOn, userEvent } from "storybook/test"

import { AspectRatio } from "@athene-x/ui/components/aspect-ratio"
import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"

const meta = {
  title: "Components/AspectRatio",
  component: AspectRatio,
} satisfies Meta<typeof AspectRatio>

export default meta
type Story = StoryObj<typeof meta>

// A square picture, so object-fit visibly matters in a non-square frame.
const squarePicture =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#64748b"/><circle cx="100" cy="100" r="60" fill="#f8fafc"/></svg>'
  )

export const Ratios: Story = {
  render: () => (
    <div className="grid w-32 max-w-full gap-2">
      <AspectRatio className="bg-muted" />
      <AspectRatio ratio={16 / 9} className="bg-muted" />
      <AspectRatio ratio={4 / 5} className="bg-muted" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const frames = [
      ...canvasElement.querySelectorAll("[data-slot=aspect-ratio]"),
    ]
    for (const frame of frames) {
      await expect(frame.getBoundingClientRect().width).toBe(128)
    }
    await expect(
      frames.map((frame) => frame.getBoundingClientRect().height)
    ).toEqual([128, 72, 160])
  },
}

const gallery = [
  ["Square", 1],
  ["Classic", 4 / 3],
  ["Photo", 3 / 2],
  ["Cinema", 21 / 9],
  ["Portrait", 9 / 16],
  ["Tall", 1 / 2],
] as const

export const Gallery: Story = {
  render: () => (
    <ul className="grid w-64 grid-cols-2 gap-2">
      {gallery.map(([name, ratio]) => (
        <li key={name} className="min-w-0">
          <AspectRatio
            ratio={ratio}
            data-testid={name}
            className="grid place-items-center rounded-md bg-muted text-xs"
          >
            {name}
          </AspectRatio>
        </li>
      ))}
    </ul>
  ),
  play: async ({ canvas }) => {
    for (const [name, ratio] of gallery) {
      const rect = canvas.getByTestId(name).getBoundingClientRect()
      await expect(rect.width).toBe(124)
      await expect(rect.width / rect.height).toBeCloseTo(ratio, 2)
    }
  },
}

export const Image: Story = {
  render: () => (
    <figure className="w-48">
      <AspectRatio ratio={3 / 2} className="overflow-hidden rounded-md">
        <img
          src={squarePicture}
          alt="วงกลมสีขาวบนพื้นเทา"
          className="absolute inset-0 size-full object-cover"
        />
      </AspectRatio>
      <figcaption className="mt-1 text-xs text-muted-foreground">
        ภาพตัวอย่างในกรอบ 3:2
      </figcaption>
    </figure>
  ),
  play: async ({ canvas, canvasElement }) => {
    const frame = canvasElement.querySelector("[data-slot=aspect-ratio]")!
    const image = canvas.getByRole("img", { name: "วงกลมสีขาวบนพื้นเทา" })
    await expect(frame.getBoundingClientRect().height).toBe(128)
    // The media box matches the frame exactly, so the frame's ratio wins
    // over the picture's own 1:1.
    await expect(image.getBoundingClientRect()).toMatchObject({
      width: 192,
      height: 128,
    })
    await expect(getComputedStyle(image).objectFit).toBe("cover")
    await expect(getComputedStyle(frame).position).toBe("relative")
  },
}

export const ObjectFit: Story = {
  render: () => (
    <div className="flex w-80 gap-2">
      {(["cover", "contain"] as const).map((fit) => (
        <AspectRatio
          key={fit}
          ratio={16 / 9}
          className="min-w-0 flex-1 bg-muted"
        >
          <img
            src={squarePicture}
            alt={`${fit} fit`}
            className={
              fit === "cover"
                ? "absolute inset-0 size-full object-cover"
                : "absolute inset-0 size-full object-contain"
            }
          />
        </AspectRatio>
      ))}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const frames = [
      ...canvasElement.querySelectorAll("[data-slot=aspect-ratio]"),
    ]
    for (const frame of frames) {
      await expect(frame.getBoundingClientRect().width).toBe(156)
      await expect(frame.getBoundingClientRect().height).toBeCloseTo(87.75, 1)
    }
    const cover = canvas.getByRole("img", { name: "cover fit" })
    const contain = canvas.getByRole("img", { name: "contain fit" })
    await expect(getComputedStyle(cover).objectFit).toBe("cover")
    await expect(getComputedStyle(contain).objectFit).toBe("contain")
    for (const image of [cover, contain]) {
      await expect(image.getBoundingClientRect().width).toBe(156)
      await expect(image.getBoundingClientRect().height).toBeCloseTo(87.75, 1)
    }
  },
}

export const Embed: Story = {
  render: () => (
    <div className="w-64">
      <AspectRatio ratio={16 / 9} className="overflow-hidden rounded-md">
        <iframe
          title="วิดีโอแนะนำผลิตภัณฑ์"
          src="about:blank"
          sandbox=""
          className="absolute inset-0 size-full border-0 bg-muted"
        />
      </AspectRatio>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector("[data-slot=aspect-ratio]")!
    const embed = canvasElement.querySelector("iframe")!
    await expect(embed).toHaveAttribute("title", "วิดีโอแนะนำผลิตภัณฑ์")
    await expect(frame.getBoundingClientRect().height).toBe(144)
    await expect(embed.getBoundingClientRect()).toMatchObject({
      width: 256,
      height: 144,
    })
    await expect(getComputedStyle(embed).borderTopWidth).toBe("0px")
  },
}

export const Narrow: Story = {
  render: () => (
    <div className="grid w-40 gap-2">
      <div className="flex gap-2">
        <div className="w-16 shrink-0 rounded-md bg-muted" />
        <AspectRatio
          ratio={16 / 9}
          data-testid="flex-item"
          className="min-w-0 bg-muted"
        />
      </div>
      <div className="w-24">
        <AspectRatio ratio={16 / 9} data-testid="shrunk" className="bg-muted" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    // Takes the remaining flex space (160 - 64 - 8) and keeps the ratio.
    const flexItem = canvas.getByTestId("flex-item").getBoundingClientRect()
    await expect(flexItem.width).toBe(88)
    await expect(flexItem.height).toBeCloseTo(49.5, 1)
    const shrunk = canvas.getByTestId("shrunk").getBoundingClientRect()
    await expect(shrunk.width).toBe(96)
    await expect(shrunk.height).toBe(54)
  },
}

export const Overflow: Story = {
  render: () => (
    <div className="flex w-72 gap-2">
      <AspectRatio
        ratio={16 / 9}
        data-testid="clipped"
        className="min-w-0 flex-1 overflow-hidden rounded-md bg-muted p-2 text-xs"
      >
        {"ข้อความยาวมาก ".repeat(20)}
      </AspectRatio>
      <AspectRatio
        ratio={16 / 9}
        data-testid="scrolling"
        className="min-w-0 flex-1 overflow-y-auto rounded-md bg-muted p-2 text-xs"
        tabIndex={0}
        aria-label="รายละเอียดเพิ่มเติม"
      >
        {"A very long description ".repeat(20)}
      </AspectRatio>
    </div>
  ),
  play: async ({ canvas }) => {
    const clipped = canvas.getByTestId("clipped")
    const scrolling = canvas.getByTestId("scrolling")
    for (const frame of [clipped, scrolling]) {
      // The frame keeps its ratio instead of growing with the text.
      await expect(frame.getBoundingClientRect().height).toBeCloseTo(
        frame.getBoundingClientRect().width / (16 / 9),
        1
      )
      await expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
    }
    await expect(getComputedStyle(clipped).overflow).toBe("hidden")
    await userEvent.tab()
    await expect(scrolling).toHaveFocus()
    scrolling.scrollTop = 40
    await expect(scrolling.scrollTop).toBeGreaterThan(0)
  },
}

export const MediaFrame: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div
      data-theme="editorial"
      className="w-40 bg-background p-2 text-foreground"
    >
      <AspectRatio
        ratio={16 / 9}
        render={<figure className="rounded-md" style={{ margin: 0 }} />}
        className="grid place-items-center bg-muted"
      >
        <Button variant="outline">Play</Button>
      </AspectRatio>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const frame = canvasElement.querySelector("figure")!
    await expect(document.documentElement).toHaveClass("dark")
    await expect(frame.getBoundingClientRect().height).toBe(81)
    await expect(getComputedStyle(frame).marginLeft).toBe("0px")
    await expect(getComputedStyle(frame).overflow).toBe("visible")
    await userEvent.tab()
    await expect(canvas.getByRole("button", { name: "Play" })).toHaveFocus()
  },
}

export const CardMedia: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-4">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="w-56 bg-background p-2">
          <Card size="sm" className="overflow-hidden pt-0">
            <AspectRatio ratio={2} className="bg-muted">
              <img
                src={squarePicture}
                alt=""
                className="absolute inset-0 size-full object-cover"
              />
            </AspectRatio>
            <CardHeader>
              <CardTitle>ธีม {theme}</CardTitle>
              <CardDescription>ภาพปกเต็มความกว้างการ์ด</CardDescription>
            </CardHeader>
            <CardContent>เนื้อหาการ์ด</CardContent>
          </Card>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const cards = [...canvasElement.querySelectorAll("[data-slot=card]")]
    await expect(cards).toHaveLength(3)
    for (const card of cards) {
      const frame = card.querySelector("[data-slot=aspect-ratio]")!
      const cardRect = card.getBoundingClientRect()
      const frameRect = frame.getBoundingClientRect()
      const border = parseFloat(getComputedStyle(card).borderTopWidth)
      // Edge to edge: the cover spans the card inside its border.
      await expect(frameRect.width).toBeCloseTo(cardRect.width - 2 * border, 1)
      await expect(frameRect.height).toBeCloseTo(frameRect.width / 2, 1)
      await expect(frameRect.top).toBeCloseTo(cardRect.top + border, 1)
    }
    await expect(
      new Set(cards.map((card) => getComputedStyle(card).borderTopWidth)).size
    ).toBeGreaterThan(1)
  },
}

export const Invalid: Story = {
  args: { ratio: 0, className: "w-16 bg-muted" },
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  play: async ({ canvasElement }) => {
    await expect(console.warn).toHaveBeenCalledWith(
      "AspectRatio: ratio must be a positive finite number, but got 0."
    )
    const frame = canvasElement.querySelector("[data-slot=aspect-ratio]")!
    await expect(frame.getBoundingClientRect().height).toBe(64)
  },
}

export const NotFinite: Story = {
  args: { ratio: Number.POSITIVE_INFINITY, className: "w-16 bg-muted" },
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  play: async ({ canvasElement }) => {
    await expect(console.warn).toHaveBeenCalledWith(
      "AspectRatio: ratio must be a positive finite number, but got Infinity."
    )
    const frame = canvasElement.querySelector("[data-slot=aspect-ratio]")!
    await expect(frame.getBoundingClientRect().height).toBe(64)
  },
}
