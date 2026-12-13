import { Slider } from "@base-ui/react/slider"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Direction, useDirection } from "@athene-x/ui/components/direction"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@athene-x/ui/components/popover"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@athene-x/ui/components/tabs"

import { inDark, referencePlay } from "../internal/story"

const meta = {
  title: "Components/Direction",
  component: Direction,
} satisfies Meta<typeof Direction>

export default meta
type Story = StoryObj<typeof meta>

function Volume({ label }: { label: string }) {
  return (
    <Slider.Root defaultValue={50} data-direction={useDirection()}>
      <Slider.Control className="relative flex h-8 w-28 items-center">
        <Slider.Track className="h-1 w-full rounded-full bg-muted">
          <Slider.Thumb
            aria-label={label}
            className="size-4 rounded-full bg-primary"
          />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  )
}

function Probe({ name }: { name: string }) {
  return <span data-testid={name}>{useDirection()}</span>
}

export const LeftToRight: Story = {
  render: (args) => (
    <Direction {...args}>
      <Volume label="Volume" />
    </Direction>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const boundary = canvasElement.querySelector("[data-slot=direction]")!
    await expect(getComputedStyle(boundary).direction).toBe("ltr")
    await expect(boundary.querySelector("[data-direction]")).toHaveAttribute(
      "data-direction",
      "ltr"
    )
    const slider = canvas.getByRole("slider", { name: "Volume" })
    await userEvent.tab()
    await expect(slider).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(slider).toHaveValue("51")
  }),
}

export const RightToLeft: Story = {
  globals: { theme: "dark" },
  args: { direction: "rtl", render: <section className="w-36" /> },
  render: (args) => (
    <Direction {...args} lang="ar" className="bg-background">
      <Volume label="مستوى الصوت" />
      <Direction lang="en">
        <p>English transcription</p>
      </Direction>
    </Direction>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const boundary = canvasElement.querySelector("section")!
    await expect(boundary).toHaveAttribute("dir", "rtl")
    await expect(boundary.getBoundingClientRect().width).toBe(144)
    await expect(getComputedStyle(boundary).direction).toBe("rtl")
    await expect(
      getComputedStyle(canvas.getByText("English transcription")).direction
    ).toBe("ltr")
    const slider = canvas.getByRole("slider", { name: "مستوى الصوت" })
    await userEvent.tab()
    await expect(slider).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(slider).toHaveValue("49")
  }),
}

export const Nested: Story = {
  render: () => (
    <Direction direction="rtl" data-testid="outer">
      <Probe name="outer-probe" />
      <Direction data-testid="middle">
        <Probe name="middle-probe" />
        <Direction direction="rtl" data-testid="inner">
          <Probe name="inner-probe" />
        </Direction>
      </Direction>
    </Direction>
  ),
  play: referencePlay(async ({ canvas }) => {
    const levels = [
      ["outer", "rtl"],
      ["middle", "ltr"],
      ["inner", "rtl"],
    ] as const
    for (const [name, direction] of levels) {
      const wrapper = canvas.getByTestId(name)
      await expect(wrapper).toHaveAttribute("dir", direction)
      await expect(wrapper).toHaveAttribute("data-slot", "direction")
      await expect(getComputedStyle(wrapper).direction).toBe(direction)
      // Context and DOM must agree, or keyboard behavior disagrees with layout.
      await expect(canvas.getByTestId(`${name}-probe`)).toHaveTextContent(
        direction
      )
    }
  }),
}

export const LogicalProperties: Story = {
  render: () => (
    <div className="grid w-40 gap-2">
      <Direction direction="rtl" className="flex justify-start">
        <span className="ps-4" lang="ar">
          أولاً
        </span>
      </Direction>
      <Direction className="flex justify-start">
        <span className="ps-4" lang="th">
          ก่อน
        </span>
      </Direction>
    </div>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const [rtl, ltr] = [
      ...canvasElement.querySelectorAll("[data-slot=direction]"),
    ]
    const arabic = canvas.getByText("أولاً")
    const thai = canvas.getByText("ก่อน")
    await expect(getComputedStyle(arabic).paddingRight).toBe("16px")
    await expect(getComputedStyle(arabic).paddingLeft).toBe("0px")
    await expect(arabic.getBoundingClientRect().right).toBeCloseTo(
      rtl!.getBoundingClientRect().right,
      0
    )
    await expect(getComputedStyle(thai).paddingLeft).toBe("16px")
    await expect(thai.getBoundingClientRect().left).toBeCloseTo(
      ltr!.getBoundingClientRect().left,
      0
    )
  }),
}

export const KeyboardNavigation: Story = {
  render: () => (
    <Direction direction="rtl" lang="ar" className="w-64">
      <Tabs defaultValue="profile">
        <TabsList aria-label="الحساب">
          <TabsTrigger value="profile">الملف الشخصي</TabsTrigger>
          <TabsTrigger value="privacy">الخصوصية</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">إعدادات الملف الشخصي</TabsContent>
        <TabsContent value="privacy">إعدادات الخصوصية</TabsContent>
      </Tabs>
    </Direction>
  ),
  play: referencePlay(async ({ canvas }) => {
    const profile = canvas.getByRole("tab", { name: "الملف الشخصي" })
    const privacy = canvas.getByRole("tab", { name: "الخصوصية" })
    await expect(profile.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      privacy.getBoundingClientRect().right
    )
    await userEvent.tab()
    await expect(profile).toHaveFocus()
    await userEvent.keyboard("{ArrowLeft}")
    await expect(privacy).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(profile).toHaveFocus()
  }),
}

export const PopupSide: Story = {
  render: () => (
    <Direction direction="rtl" lang="ar" className="flex w-64 justify-start">
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>
          التفاصيل
        </PopoverTrigger>
        <PopoverContent dir="rtl" side="inline-end" className="w-40">
          <PopoverHeader>
            <PopoverTitle>تفاصيل العميل</PopoverTitle>
            <PopoverDescription>يفتح على الجانب المنطقي.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
    </Direction>
  ),
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "التفاصيل" })
    await userEvent.click(trigger)
    const panel = await screen.findByRole("dialog", { name: "تفاصيل العميل" })
    await Promise.all(
      panel.getAnimations().map((animation) => animation.finished)
    )
    await expect(getComputedStyle(panel).direction).toBe("rtl")
    const positioner = panel.parentElement!
    await expect(positioner).toHaveAttribute("data-side", "inline-end")
    await expect(positioner.getBoundingClientRect().right).toBeLessThanOrEqual(
      trigger.getBoundingClientRect().left
    )
    await waitFor(() =>
      expect(within(panel).getByText("يفتح على الجانب المنطقي.")).toBeVisible()
    )
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  }),
}

export const RenderChildren: Story = {
  args: {
    direction: "rtl",
    className: "w-32",
    render: (
      <aside aria-label="ملاحظة" className="p-2">
        نص من عنصر العرض
      </aside>
    ),
  },
  play: referencePlay(async ({ canvas }) => {
    const aside = canvas.getByRole("complementary", { name: "ملاحظة" })
    await expect(aside).toHaveAttribute("dir", "rtl")
    await expect(aside).toHaveAttribute("data-slot", "direction")
    await expect(aside).toHaveTextContent("نص من عنصر العرض")
    await expect(aside.getBoundingClientRect().width).toBe(128)
    await expect(getComputedStyle(aside).paddingLeft).toBe("8px")
  }),
}

export const RenderElementDirection: Story = {
  args: {
    direction: "rtl",
    render: <section dir="ltr" aria-label="قسم" className="ps-4" />,
    children: <Probe name="inner" />,
  },
  play: referencePlay(async ({ canvas }) => {
    const section = canvas.getByRole("region", { name: "قسم" })
    // `dir` follows `direction`, so the DOM and the provider can't disagree.
    await expect(section).toHaveAttribute("dir", "rtl")
    await expect(canvas.getByTestId("inner")).toHaveTextContent("rtl")
    await expect(getComputedStyle(section).paddingRight).toBe("16px")
    await expect(getComputedStyle(section).paddingLeft).toBe("0px")
  }),
}

/** Both directions, the `render` element and a nested section. */
export const Matrix: Story = {
  render: () => (
    <div className="grid w-64 gap-3">
      <Direction>
        <p>Left to right</p>
      </Direction>
      <Direction direction="rtl" lang="ar">
        <p>من اليمين إلى اليسار</p>
      </Direction>
      <Direction direction="rtl" lang="ar" render={<section />}>
        <p>قسم</p>
        <Direction lang="en">
          <p>Nested left to right</p>
        </Direction>
      </Direction>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
