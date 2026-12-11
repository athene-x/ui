import type { Meta, StoryObj } from "@storybook/react-vite"
import { type CSSProperties, useEffect, useState } from "react"
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test"

import { Avatar, AvatarFallback } from "@athene-x/ui/components/avatar"
import {
  Gantt,
  GanttBar,
  GanttBaseline,
  GanttGroup,
  GanttList,
  GanttMarker,
  GanttRow,
  GanttTimeline,
  GanttTodayButton,
  GanttToolbar,
} from "@athene-x/ui/components/gantt"

const dec = (day: number) => new Date(2026, 11, day)

const meta = {
  title: "Components/Gantt",
  component: Gantt,
  args: { start: dec(1), end: dec(14) },
} satisfies Meta<typeof Gantt>

export default meta
type Story = StoryObj<typeof meta>

function slot(root: HTMLElement, name: string) {
  return [...root.querySelectorAll<HTMLElement>(`[data-slot=${name}]`)]
}

function box(element: Element) {
  return element.getBoundingClientRect()
}

function rangeText(start: Date, end: Date, locale = "en") {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).formatRange(start, end)
}

// Rows and bars are named by visually hidden text, not aria-label, which
// screen readers in browse mode often skip on list items.
function srItems(root: HTMLElement, name: string | RegExp) {
  return [
    ...root.querySelectorAll<HTMLElement>(
      "[data-slot=gantt-row-name], [data-slot=gantt-row-jump], [data-slot=gantt-bar-name]"
    ),
  ]
    .filter((node) =>
      typeof name === "string"
        ? node.textContent === name
        : name.test(node.textContent ?? "")
    )
    .map((node) => node.closest("li")!)
}

function item(root: HTMLElement, name: string | RegExp) {
  const [found] = srItems(root, name)
  if (!found) throw new Error(`No row or bar named ${String(name)}`)
  return found
}

function dayLeft(root: HTMLElement, day: number) {
  return box(slot(root, "gantt-unit")[day - 1]!).left
}

export const Header: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline />
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const [header] = slot(canvasElement, "gantt-header")
    for (const cell of header!.children) {
      await expect(cell).toHaveAttribute("aria-hidden", "true")
    }
    await expect(getComputedStyle(header!).position).toBe("sticky")
    await expect(slot(canvasElement, "gantt-period")[0]).toHaveTextContent(
      "December 2026"
    )
    const period = slot(canvasElement, "gantt-period")[0]!
    await expect(getComputedStyle(period).boxShadow).toMatch(/inset/)
    await expect(getComputedStyle(period).boxShadow).toMatch(/0px -1px 0px/)
    await expect(box(period).bottom).toBeLessThanOrEqual(
      box(slot(canvasElement, "gantt-unit")[0]!).top + 0.5
    )
    const days = slot(canvasElement, "gantt-unit")
    await expect(days).toHaveLength(14)
    await expect(
      days
        .filter((day) => day.hasAttribute("data-weekend"))
        .map((day) => day.textContent)
    ).toEqual(["5", "6", "12", "13"])
    await expect(box(days[0]!).width).toBe(40)
  },
}

export const Scales: Story = {
  render: () => (
    <div className="grid gap-4">
      <Gantt
        start={dec(1)}
        end={dec(31)}
        scale="week"
        locale="en"
        today={null}
        label="Weekly timeline"
      >
        <GanttTimeline />
      </Gantt>
      <Gantt
        start={dec(1)}
        end={dec(31)}
        scale="month"
        locale="en"
        today={null}
      >
        <GanttTimeline />
      </Gantt>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [week, month] = slot(canvasElement, "gantt")
    await expect(getComputedStyle(week!).getPropertyValue("--gantt-day")).toBe(
      "16px"
    )
    await expect(getComputedStyle(month!).getPropertyValue("--gantt-day")).toBe(
      "4px"
    )
    const firstWeek = slot(week!, "gantt-unit")[0]!
    await expect(firstWeek).toHaveTextContent("Dec 1")
    await expect(box(firstWeek).width).toBe(6 * 16)
    await expect(slot(month!, "gantt-unit")[0]).toHaveTextContent("Dec")
    await expect(slot(month!, "gantt-period")[0]).toHaveTextContent("2026")
  },
}

export const TodayLine: Story = {
  render: () => (
    <div className="w-80">
      <Gantt start={dec(1)} end={dec(31)} locale="en" today={dec(20)}>
        <GanttTimeline>
          <GanttRow id="r" label="Release">
            <GanttBar id="b" start={dec(18)} end={dec(22)} label="Release" />
          </GanttRow>
        </GanttTimeline>
      </Gantt>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const line = canvas.getByRole("separator", { name: "Today" })
    const day20 = slot(canvasElement, "gantt-unit")[19]!
    await expect(
      Math.abs(box(line).left - box(day20).left)
    ).toBeLessThanOrEqual(1)
    const root = slot(canvasElement, "gantt")[0]!
    await waitFor(() => expect(root.scrollLeft).toBeGreaterThan(0))
    await expect(box(line).left).toBeGreaterThanOrEqual(box(root).left)
    await expect(box(line).right).toBeLessThanOrEqual(box(root).right)
  },
}

export const Empty: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} today={null}>
      <GanttTimeline />
    </Gantt>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No items")).toBeVisible()
  },
}

export const EndBeforeStartWarns: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <Gantt start={dec(10)} end={dec(1)} today={null}>
      <GanttTimeline />
    </Gantt>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No items")).toBeVisible()
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("Gantt: end")
    )
  },
}

const tasks = [
  { id: "design", title: "Design login", start: dec(3), end: dec(5) },
  { id: "api", title: "Connect API", start: dec(4), end: dec(9) },
  { id: "test", title: "Test", start: dec(10), end: dec(11) },
]

export const TaskView: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline>
        {tasks.map((task) => (
          <GanttRow key={task.id} id={task.id} label={task.title}>
            <GanttBar
              id={task.id}
              start={task.start}
              end={task.end}
              label={task.title}
            >
              {task.title}
            </GanttBar>
          </GanttRow>
        ))}
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(
      srItems(canvasElement, /^(Design login|Connect API|Test)$/)
    ).toHaveLength(3)
    const row = item(canvasElement, "Design login")
    await expect(row).not.toHaveAttribute("aria-label")
    const design = item(
      canvasElement,
      `Design login, ${rangeText(dec(3), dec(5))}`
    )
    await expect(design).not.toHaveAttribute("aria-label")
    await expect(canvas.getAllByRole("listitem").length).toBeGreaterThan(3)
    const bar = design.querySelector("[data-slot=gantt-bar]")!
    await expect(
      Math.abs(box(bar).left - dayLeft(canvasElement, 3))
    ).toBeLessThanOrEqual(1)
    await expect(box(bar).width).toBe(120)
    await expect(getComputedStyle(bar).height).toBe("32px")
    await expect(getComputedStyle(bar).borderInlineStartWidth).toBe("0px")
    await expect(getComputedStyle(bar).fontSize).toBe("14px")
  },
}

export const PeopleView: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="sk" label="Somchai">
          <GanttBar id="a" start={dec(1)} end={dec(5)} label="Login" />
          <GanttBar id="b" start={dec(6)} end={dec(8)} label="Review" />
          <GanttBar id="c" start={dec(5)} end={dec(7)} label="Hotfix" />
        </GanttRow>
        <GanttRow id="pn" label="Preeya">
          <GanttBar id="d" start={dec(2)} end={dec(4)} label="API" />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const top = (name: string) =>
      box(item(canvasElement, new RegExp(`^${name},`))).top
    await expect(top("Login")).toBe(top("Review"))
    await expect(top("Hotfix") - top("Login")).toBe(36)
    const somchai = item(canvasElement, "Somchai")
    const preeya = item(canvasElement, "Preeya")
    await expect(box(somchai).height).toBeGreaterThan(box(preeya).height)
  },
}

const variants = [
  "neutral",
  "brand",
  "success",
  "warning",
  "destructive",
] as const

export const Variants: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(7)} locale="en" today={null}>
      <GanttTimeline>
        {variants.map((variant) => (
          <GanttRow key={variant} id={variant} label={variant}>
            <GanttBar
              id={variant}
              start={dec(1)}
              end={dec(4)}
              label={variant}
              variant={variant}
            >
              {variant}
            </GanttBar>
          </GanttRow>
        ))}
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const bars = slot(canvasElement, "gantt-bar")
    await expect(
      new Set(bars.map((bar) => getComputedStyle(bar).backgroundColor)).size
    ).toBe(5)
    const destructive = bars.find(
      (bar) => bar.dataset.variant === "destructive"
    )!
    await expect(
      getComputedStyle(destructive).getPropertyValue("--gantt-bar")
    ).toBe(
      getComputedStyle(document.documentElement).getPropertyValue(
        "--destructive"
      )
    )
  },
}

export const ClickableBars: Story = {
  args: { onClick: fn() },
  render: (args) => (
    <Gantt start={dec(1)} end={dec(7)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="r1" label="Design">
          <GanttBar
            id="open"
            start={dec(2)}
            end={dec(3)}
            label="Design"
            onClick={args.onClick as () => void}
          >
            Design
          </GanttBar>
        </GanttRow>
        <GanttRow id="r2" label="Plain">
          <GanttBar id="plain" start={dec(2)} end={dec(3)} label="Plain">
            Plain
          </GanttBar>
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", {
      name: `Design, ${rangeText(dec(2), dec(3))}`,
    })
    canvas.getByRole("region", { name: "Timeline" }).focus()
    await userEvent.tab()
    await expect(button).toHaveFocus()
    await expect(getComputedStyle(button).boxShadow).not.toBe("none")
    await userEvent.keyboard("{Enter}")
    await expect(args.onClick).toHaveBeenCalledOnce()
    await expect(canvas.queryByRole("button", { name: /^Plain/ })).toBeNull()
    await userEvent.tab()
    await expect(button).not.toHaveFocus()
  },
}

export const ClippedEdges: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="early" label="Early">
          <GanttBar
            id="early"
            start={new Date(2026, 10, 28)}
            end={dec(2)}
            label="Early"
          />
        </GanttRow>
        <GanttRow id="late" label="Late">
          <GanttBar id="late" start={dec(12)} end={dec(20)} label="Late" />
        </GanttRow>
        <GanttRow id="january" label="January">
          <GanttBar
            id="jan"
            start={new Date(2027, 0, 5)}
            end={new Date(2027, 0, 6)}
            label="January"
          />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const early = item(
      canvasElement,
      `Early, ${rangeText(new Date(2026, 10, 28), dec(2))}, Starts before this range`
    )
    await expect(
      early.querySelector("[data-slot=gantt-bar-clip-start]")
    ).not.toBeNull()
    const late = item(canvasElement, /^Late,.*Continues after this range$/)
    await expect(
      late.querySelector("[data-slot=gantt-bar-clip-end]")
    ).not.toBeNull()
    await expect(item(canvasElement, "January")).toBeVisible()
    await expect(srItems(canvasElement, /^January,/)).toHaveLength(0)
    await expect(slot(canvasElement, "gantt-bar")).toHaveLength(2)
  },
}

const longTitle =
  "Migrate every customer invoice from the legacy billing system"

export const LongBarText: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(7)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="long" label="Migration">
          <GanttBar id="long" start={dec(2)} end={dec(3)} label={longTitle}>
            {longTitle}
          </GanttBar>
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const text = slot(canvasElement, "gantt-bar-text")[0]!
    await expect(getComputedStyle(text).overflow).toBe("hidden")
    await expect(getComputedStyle(text).textOverflow).toBe("ellipsis")
    await expect(text.scrollWidth).toBeGreaterThan(text.clientWidth)
    await expect(
      item(canvasElement, new RegExp(`^${longTitle},`))
    ).toBeVisible()
  },
}

export const BadDatesWarn: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <Gantt start={dec(1)} end={dec(7)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="r" label="Bad">
          <GanttBar id="x" start={dec(2)} label="No end" />
        </GanttRow>
        <GanttRow id="s" label="Backwards">
          <GanttBar id="y" start={dec(4)} end={dec(2)} label="Backwards" />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const bars = slot(canvasElement, "gantt-bar")
    await expect(bars.map((bar) => box(bar).width)).toEqual([40, 40])
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('GanttBar: "x" has no end')
    )
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('GanttBar: "y" ends before it starts')
    )
  },
}

const people = [
  { id: "sk", name: "Somchai Kittisak", initials: "SK" },
  { id: "pn", name: "Preeya Naree", initials: "PN" },
]

export const WithList: Story = {
  render: () => (
    <div className="w-[32rem]">
      <Gantt start={dec(1)} end={dec(31)} locale="en" today={null}>
        <GanttList title="Tasks" />
        <GanttTimeline>
          {people.map((person, index) => (
            <GanttRow
              key={person.id}
              id={person.id}
              textLabel={person.name}
              label={
                <>
                  <Avatar size="sm" decorative>
                    <AvatarFallback>{person.initials}</AvatarFallback>
                  </Avatar>
                  {person.name}
                </>
              }
            >
              <GanttBar
                id={person.id}
                start={dec(3 + index * 2)}
                end={dec(8 + index * 2)}
                label={person.name}
              />
            </GanttRow>
          ))}
        </GanttTimeline>
      </Gantt>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const root = canvas.getByRole("region", { name: "Timeline" })
    await expect(slot(canvasElement, "gantt-corner")[0]).toHaveTextContent(
      "Tasks"
    )
    const label = slot(canvasElement, "gantt-row-label")[0]!
    await expect(label).toHaveTextContent("Somchai Kittisak")
    const bar = slot(canvasElement, "gantt-bar")[0]!
    const labelLeft = box(label).left
    const barLeft = box(bar).left
    await expect(barLeft).toBeGreaterThanOrEqual(box(label).right - 1)
    root.scrollLeft = 400
    await waitFor(() => expect(box(bar).left).toBeCloseTo(barLeft - 400, 0))
    await expect(box(label).left).toBe(labelLeft)
  },
}

function CollapsibleList() {
  const [collapsed, setCollapsed] = useState(false)
  return (
    <div className="flex w-[32rem] flex-col gap-2">
      <button
        type="button"
        className="self-start rounded-md border px-2 py-1 text-sm"
        onClick={() => setCollapsed((value) => !value)}
      >
        {collapsed ? "Show list" : "Hide list"}
      </button>
      <Gantt
        start={dec(1)}
        end={dec(31)}
        locale="en"
        today={null}
        listCollapsed={collapsed}
      >
        <GanttList title="Tasks" />
        <GanttTimeline>
          <GanttGroup label="Sprint 1">
            <GanttRow id="design" label="Design login">
              <GanttBar
                id="design"
                start={dec(3)}
                end={dec(5)}
                label="Design"
              />
            </GanttRow>
          </GanttGroup>
        </GanttTimeline>
      </Gantt>
    </div>
  )
}

export const CollapsedList: Story = {
  render: () => <CollapsibleList />,
  play: async ({ canvas, canvasElement }) => {
    const root = canvas.getByRole("region", { name: "Timeline" })
    const label = slot(canvasElement, "gantt-row-label")[0]!
    const bar = slot(canvasElement, "gantt-bar")[0]!
    const openLeft = box(bar).left
    await expect(getComputedStyle(label).visibility).toBe("visible")

    await userEvent.click(canvas.getByRole("button", { name: "Hide list" }))
    await expect(root).toHaveAttribute("data-list-collapsed")
    await waitFor(() => expect(box(label).width).toBe(0))
    await waitFor(() =>
      expect(getComputedStyle(label).visibility).toBe("hidden")
    )
    await expect(box(bar).left).toBeLessThan(openLeft)
    await expect(slot(canvasElement, "gantt-row-label")).toHaveLength(1)
    await expect(
      slot(canvasElement, "gantt-group-label")[0]!
    ).toHaveTextContent("Sprint 1")

    await userEvent.click(canvas.getByRole("button", { name: "Show list" }))
    await expect(root).not.toHaveAttribute("data-list-collapsed")
    await expect(getComputedStyle(label).visibility).toBe("visible")
    await waitFor(() => expect(box(bar).left).toBe(openLeft))
  },
}

export const WithoutList: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="r" label="Design">
          <GanttBar id="b" start={dec(1)} end={dec(2)} label="Design" />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvas, canvasElement }) => {
    const root = canvas.getByRole("region", { name: "Timeline" })
    await expect(slot(canvasElement, "gantt-row-label")).toHaveLength(0)
    await expect(slot(canvasElement, "gantt-corner")).toHaveLength(0)
    const borderLeft = Number.parseFloat(getComputedStyle(root).borderLeftWidth)
    await expect(dayLeft(canvasElement, 1)).toBe(box(root).left + borderLeft)
  },
}

export const NarrowWithLongLabels: Story = {
  render: () => (
    <div className="w-80">
      <Gantt start={dec(1)} end={dec(31)} locale="en" today={null}>
        <GanttList title="Tasks" />
        <GanttTimeline>
          <GanttRow
            id="long"
            label="Prepare the year-end customer satisfaction survey report"
          >
            <GanttBar id="b" start={dec(2)} end={dec(6)} label="Survey" />
          </GanttRow>
        </GanttTimeline>
      </Gantt>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const root = canvas.getByRole("region", { name: "Timeline" })
    await expect(box(root).width).toBe(320)
    await expect(root.scrollWidth).toBeGreaterThan(root.clientWidth)
    const label = slot(canvasElement, "gantt-row-label")[0]!
    await expect(box(label).width).toBeLessThanOrEqual(
      0.4 * root.clientWidth + 1
    )
    const text = label.querySelector<HTMLElement>("[data-slot=gantt-row-jump]")!
    await expect(text.scrollWidth).toBeGreaterThan(text.clientWidth)
    await expect(text).toHaveAttribute(
      "title",
      "Prepare the year-end customer satisfaction survey report"
    )
  },
}

export const Groups: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttList title="Projects" />
      <GanttTimeline>
        <GanttGroup label="Website">
          <GanttRow id="design" label="Design login">
            <GanttBar
              id="design"
              start={dec(3)}
              end={dec(5)}
              label="Design login"
            />
          </GanttRow>
          <GanttRow id="api" label="Connect API">
            <GanttBar
              id="api"
              start={dec(4)}
              end={dec(9)}
              label="Connect API"
            />
          </GanttRow>
        </GanttGroup>
        <GanttGroup label="Mobile app">
          <GanttRow id="store" label="Store listing">
            <GanttBar
              id="store"
              start={dec(8)}
              end={dec(10)}
              label="Store listing"
            />
          </GanttRow>
        </GanttGroup>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvas, canvasElement }) => {
    const website = canvas.getByRole("button", { name: "Website" })
    await expect(website).toHaveAttribute("aria-expanded", "true")
    const band = slot(canvasElement, "gantt-group-band")[0]!
    await expect(
      Math.abs(box(band).left - dayLeft(canvasElement, 3))
    ).toBeLessThanOrEqual(1)
    await expect(box(band).width).toBe(7 * 40)
    await userEvent.click(website)
    await waitFor(() =>
      expect(srItems(canvasElement, "Design login")).toHaveLength(0)
    )
    await expect(website).toHaveAttribute("aria-expanded", "false")
    await expect(item(canvasElement, "Store listing")).toBeVisible()
    await userEvent.keyboard("{Enter}")
    await waitFor(() =>
      expect(item(canvasElement, "Design login")).toBeVisible()
    )
  },
}

export const Thai: Story = {
  render: () => (
    <Gantt
      start={new Date(2026, 10, 25)}
      end={dec(14)}
      locale="th"
      today={dec(3)}
      label="ไทม์ไลน์งาน"
      todayLabel="วันนี้"
      continuesBeforeLabel="เริ่มก่อนช่วงนี้"
    >
      <GanttList title="งาน" />
      <GanttTimeline>
        <GanttRow id="quote" label="ตรวจใบเสนอราคา">
          <GanttBar
            id="quote"
            start={dec(2)}
            end={dec(4)}
            label="ตรวจใบเสนอราคา"
          >
            ตรวจใบเสนอราคา
          </GanttBar>
        </GanttRow>
        <GanttRow id="old" label="งานค้าง">
          <GanttBar
            id="old"
            start={new Date(2026, 10, 20)}
            end={dec(1)}
            label="งานค้าง"
          />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole("region", { name: "ไทม์ไลน์งาน" })
    ).toBeVisible()
    await expect(canvas.getByRole("separator", { name: "วันนี้" })).toBeVisible()
    await expect(
      slot(canvasElement, "gantt-period").map((cell) => cell.textContent)
    ).toEqual(expect.arrayContaining([expect.stringMatching(/ธันวาคม 2569/)]))
    await expect(slot(canvasElement, "gantt-corner")[0]).toHaveTextContent(
      "งาน"
    )
    await expect(
      item(canvasElement, `ตรวจใบเสนอราคา, ${rangeText(dec(2), dec(4), "th")}`)
    ).toBeVisible()
    await expect(item(canvasElement, /^งานค้าง,.*เริ่มก่อนช่วงนี้$/)).toBeVisible()
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="grid gap-3">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="bg-background p-2">
          <Gantt
            start={dec(1)}
            end={dec(7)}
            locale="en"
            today={null}
            label={`${theme} timeline`}
          >
            <GanttList title="Tasks" />
            <GanttTimeline>
              <GanttRow id={theme} label={`${theme} task`}>
                <GanttBar
                  id={theme}
                  start={dec(2)}
                  end={dec(5)}
                  label={`${theme} task`}
                  variant="brand"
                >
                  {theme} task
                </GanttBar>
              </GanttRow>
            </GanttTimeline>
          </Gantt>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const roots = slot(canvasElement, "gantt")
    await expect(
      roots.map((root) => getComputedStyle(root).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    await expect(
      new Set(roots.map((root) => getComputedStyle(root).backgroundColor)).size
    ).toBe(3)
  },
}

export const MultiLaneListLabel: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttList title="People" />
      <GanttTimeline>
        <GanttRow id="sk" label="Somchai">
          <GanttBar id="a" start={dec(1)} end={dec(5)} label="Login" />
          <GanttBar id="b" start={dec(3)} end={dec(7)} label="Hotfix" />
        </GanttRow>
        <GanttRow id="idle" label="Idle" />
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const row = item(canvasElement, "Somchai")
    const label = row.querySelector("[data-slot=gantt-row-label]")!
    await expect(box(row).height).toBeGreaterThanOrEqual(72)
    await expect(box(label).height).toBe(
      box(row).height -
        Number.parseFloat(getComputedStyle(row).borderBottomWidth)
    )
    await expect(box(item(canvasElement, "Idle")).height).toBe(36)
  },
}

export const BarsInFragment: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="sk" label="Somchai">
          <>
            <GanttBar id="a" start={dec(1)} end={dec(5)} label="Login" />
            <GanttBar id="b" start={dec(3)} end={dec(7)} label="Hotfix" />
          </>
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const top = (name: string) =>
      box(item(canvasElement, new RegExp(`^${name},`))).top
    await expect(top("Hotfix") - top("Login")).toBe(36)
  },
}

export const InvalidDateWarns: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <Gantt start={dec(1)} end={dec(7)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="r" label="Broken">
          <GanttBar
            id="bad"
            start={new Date("not a date")}
            end={dec(3)}
            label="Broken"
          />
          <GanttBar id="ok" start={dec(2)} end={dec(3)} label="Fine" />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    await expect(slot(canvasElement, "gantt-bar")).toHaveLength(1)
    await expect(item(canvasElement, "Broken")).toBeVisible()
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('GanttBar: "bad" has an invalid date')
    )
  },
}

export const DefaultToday: Story = {
  render: () => {
    const now = new Date()
    return (
      <Gantt
        start={new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3)}
        end={new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3)}
      >
        <GanttTimeline>
          <GanttRow id="r" label="Now">
            <GanttBar id="b" start={now} end={now} label="Now" />
          </GanttRow>
        </GanttTimeline>
      </Gantt>
    )
  },
  play: async ({ canvas, canvasElement }) => {
    const line = await canvas.findByRole("separator", { name: "Today" })
    const today = slot(canvasElement, "gantt-unit")[3]!
    await expect(
      Math.abs(box(line).left - box(today).left)
    ).toBeLessThanOrEqual(1)
  },
}

function LateRows() {
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 50)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="w-80">
      <Gantt start={dec(1)} end={dec(31)} locale="en" today={dec(24)}>
        <GanttTimeline>
          {loaded && (
            <GanttRow id="r" label="Release">
              <GanttBar id="b" start={dec(22)} end={dec(26)} label="Release" />
            </GanttRow>
          )}
        </GanttTimeline>
      </Gantt>
    </div>
  )
}

export const RowsArriveLater: Story = {
  render: () => <LateRows />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No items")).toBeVisible()
    const root = canvas.getByRole("region", { name: "Timeline" })
    await waitFor(() => expect(item(root, "Release")).toBeVisible())
    await waitFor(() => expect(root.scrollLeft).toBeGreaterThan(0))
  },
}

export const ConditionalRowsEmpty: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(7)} today={null}>
      <GanttTimeline>
        {false}
        {null}
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No items")).toBeVisible()
  },
}

export const GroupsWithoutList: Story = {
  render: () => (
    <div className="w-96">
      <Gantt start={dec(1)} end={dec(31)} locale="en" today={null}>
        <GanttTimeline>
          <GanttGroup label="Website">
            <GanttRow id="r" label="Design login">
              <GanttBar
                id="b"
                start={dec(3)}
                end={dec(5)}
                label="Design login"
              />
            </GanttRow>
          </GanttGroup>
        </GanttTimeline>
      </Gantt>
    </div>
  ),
  play: async ({ canvas }) => {
    const root = canvas.getByRole("region", { name: "Timeline" })
    const trigger = canvas.getByRole("button", { name: "Website" })
    const before = box(trigger).left
    root.scrollLeft = 400
    await waitFor(() => expect(root.scrollLeft).toBe(400))
    await expect(box(trigger).left).toBe(before)
  },
}

export const FocusedBarNotHidden: Story = {
  render: () => (
    <div className="w-[32rem]">
      <Gantt start={dec(1)} end={dec(31)} locale="en" today={null}>
        <GanttList title="Tasks" />
        <GanttTimeline>
          <GanttRow id="r" label="Design login">
            <GanttBar
              id="b"
              start={dec(2)}
              end={dec(3)}
              label="Design login"
              onClick={() => {}}
            >
              Design login
            </GanttBar>
          </GanttRow>
        </GanttTimeline>
      </Gantt>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const root = canvas.getByRole("region", { name: "Timeline" })
    root.scrollLeft = root.scrollWidth
    await waitFor(() => expect(root.scrollLeft).toBeGreaterThan(0))
    const bar = canvas.getByRole("button", { name: /^Design login,/ })
    // Safari and Firefox scroll a focused bar to the nearest edge (Chromium
    // centres it), which is where the pinned list would cover it.
    bar.scrollIntoView({ block: "nearest", inline: "nearest" })
    const label = slot(canvasElement, "gantt-row-label")[0]!
    await waitFor(() =>
      expect(box(bar).left).toBeGreaterThanOrEqual(box(label).right - 1)
    )
  },
}

function inView(root: HTMLElement, element: Element) {
  const area = box(root)
  const target = box(element)
  return target.left >= area.left && target.right <= area.right
}

export const TodayButton: Story = {
  render: () => (
    <div className="w-96">
      <Gantt start={dec(1)} end={dec(31)} locale="en" today={dec(24)}>
        <GanttToolbar>
          <GanttTodayButton />
        </GanttToolbar>
        <GanttTimeline>
          <GanttRow id="r" label="Release">
            <GanttBar id="b" start={dec(22)} end={dec(26)} label="Release" />
          </GanttRow>
        </GanttTimeline>
      </Gantt>
    </div>
  ),
  play: async ({ canvas }) => {
    const root = canvas.getByRole("region", { name: "Timeline" })
    const line = canvas.getByRole("separator", { name: "Today" })
    root.scrollLeft = 0
    await waitFor(() => expect(inView(root, line)).toBe(false))
    const button = canvas.getByRole("button", { name: "Today" })
    await expect(getComputedStyle(button).height).toBe("32px")
    await userEvent.click(button)
    await waitFor(() => expect(inView(root, line)).toBe(true))
  },
}

export const TodayButtonOutOfRange: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={dec(30)}>
      <GanttToolbar>
        <GanttTodayButton>วันนี้</GanttTodayButton>
      </GanttToolbar>
      <GanttTimeline>
        <GanttRow id="r" label="Design">
          <GanttBar id="b" start={dec(2)} end={dec(3)} label="Design" />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "วันนี้" })).toBeDisabled()
  },
}

export const ListJumpsToTask: Story = {
  render: () => (
    <div className="w-[32rem]">
      <Gantt start={dec(1)} end={dec(31)} locale="en" today={null}>
        <GanttList title="Tasks" />
        <GanttTimeline>
          <GanttRow id="early" label="Kick-off">
            <GanttBar id="early" start={dec(1)} end={dec(2)} label="Kick-off" />
          </GanttRow>
          <GanttRow id="late" label="Launch">
            <GanttBar
              id="launch"
              start={dec(28)}
              end={dec(30)}
              label="Launch"
            />
            <GanttBar id="prep" start={dec(25)} end={dec(26)} label="Prep" />
          </GanttRow>
          <GanttRow id="none" label="Next year">
            <GanttBar
              id="ny"
              start={new Date(2027, 1, 1)}
              end={new Date(2027, 1, 2)}
              label="Next year"
            />
          </GanttRow>
        </GanttTimeline>
      </Gantt>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const root = canvas.getByRole("region", { name: "Timeline" })
    const launch = canvas.getByRole("button", { name: "Launch" })
    const prep = item(canvasElement, /^Prep,/).querySelector(
      "[data-slot=gantt-bar]"
    )!
    await expect(inView(root, prep)).toBe(false)
    await userEvent.click(launch)
    const label = slot(canvasElement, "gantt-row-label")[0]!
    await waitFor(() => expect(inView(root, prep)).toBe(true))
    await expect(box(prep).left).toBeGreaterThanOrEqual(box(label).right - 1)

    canvas.getByRole("button", { name: "Kick-off" }).focus()
    await userEvent.keyboard("{Enter}")
    await waitFor(() => expect(root.scrollLeft).toBe(0))

    await expect(canvas.queryByRole("button", { name: "Next year" })).toBeNull()
    await expect(item(canvasElement, "Next year")).toBeVisible()
  },
}

export const QuarterAndYear: Story = {
  render: () => (
    <div className="grid gap-4">
      <Gantt
        start={new Date(2026, 9, 1)}
        end={new Date(2027, 2, 31)}
        scale="quarter"
        locale="th"
        quarterLabel={(quarter) => `ไตรมาส ${quarter}`}
        today={null}
        label="Quarterly timeline"
      >
        <GanttTimeline>
          <GanttRow id="q" label="Budget">
            <GanttBar
              id="q"
              start={new Date(2026, 10, 1)}
              end={new Date(2027, 0, 15)}
              label="Budget"
            />
          </GanttRow>
        </GanttTimeline>
      </Gantt>
      <Gantt
        start={new Date(2025, 6, 1)}
        end={new Date(2027, 5, 30)}
        scale="year"
        locale="en"
        today={null}
        label="Yearly timeline"
      >
        <GanttTimeline>
          <GanttRow id="z" label="Review">
            <GanttBar
              id="z"
              start={new Date(2026, 5, 1)}
              end={new Date(2026, 5, 20)}
              label="Review"
            />
          </GanttRow>
          <GanttRow id="y" label="Audit">
            <GanttBar
              id="y"
              start={new Date(2026, 3, 1)}
              end={new Date(2026, 3, 1)}
              label="Audit"
            />
          </GanttRow>
        </GanttTimeline>
      </Gantt>
      <Gantt
        start={dec(1)}
        end={dec(7)}
        locale="en"
        today={null}
        label="Daily timeline"
      >
        <GanttTimeline />
      </Gantt>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [quarter, year, day] = slot(canvasElement, "gantt")
    await expect(
      getComputedStyle(quarter!).getPropertyValue("--gantt-day")
    ).toBe("1.5px")
    await expect(getComputedStyle(year!).getPropertyValue("--gantt-day")).toBe(
      "0.5px"
    )
    await expect(
      slot(quarter!, "gantt-unit").map((cell) => cell.textContent)
    ).toEqual(["ไตรมาส 4", "ไตรมาส 1"])
    await expect(slot(quarter!, "gantt-period")[0]).toHaveTextContent("2569")
    await expect(slot(year!, "gantt-period")).toHaveLength(0)
    await expect(
      slot(year!, "gantt-unit").map((cell) => cell.textContent)
    ).toEqual(["2025", "2026", "2027"])
    const header = (root: HTMLElement) =>
      box(slot(root, "gantt-header")[0]!).height
    await expect(header(year!)).toBe(header(day!))
    const audit = item(year!, /^Audit,/).querySelector("[data-slot=gantt-bar]")!
    const review = item(year!, /^Review,/).querySelector(
      "[data-slot=gantt-bar]"
    )!
    await expect(box(audit).width).toBe(8)
    await expect(box(review).width).toBe(10)
  },
}

export const StickyPeriodLabels: Story = {
  render: () => (
    <div className="w-[28rem]">
      <Gantt
        start={dec(1)}
        end={new Date(2027, 0, 31)}
        locale="en"
        today={null}
      >
        <GanttList title="Tasks" />
        <GanttTimeline>
          <GanttRow id="r" label="Migration">
            <GanttBar
              id="b"
              start={dec(10)}
              end={new Date(2027, 0, 20)}
              label="Migration"
            />
          </GanttRow>
        </GanttTimeline>
      </Gantt>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const root = canvas.getByRole("region", { name: "Timeline" })
    const corner = slot(canvasElement, "gantt-corner")[0]!
    const [december, january] = slot(canvasElement, "gantt-period-label")
    root.scrollLeft = 600
    await waitFor(() => expect(root.scrollLeft).toBe(600))
    await expect(
      Math.abs(box(december!).left - box(corner).right)
    ).toBeLessThanOrEqual(1)
    await expect(december).toHaveTextContent("December 2026")
    root.scrollLeft = 31 * 40 + 200
    await waitFor(() => expect(root.scrollLeft).toBe(31 * 40 + 200))
    await expect(
      Math.abs(box(january!).left - box(corner).right)
    ).toBeLessThanOrEqual(1)
    await expect(box(december!).right).toBeLessThanOrEqual(
      box(corner).right + 1
    )
  },
}

function center(rect: DOMRect) {
  return rect.left + rect.width / 2
}

function token(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name)
}

function dateText(date: Date, locale = "en") {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}

export const Progress: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="half" label="Half">
          <GanttBar
            id="half"
            start={dec(3)}
            end={dec(6)}
            label="Half"
            progress={50}
          >
            Half
          </GanttBar>
        </GanttRow>
        <GanttRow id="clipped" label="Clipped">
          <GanttBar
            id="clipped"
            start={new Date(2026, 10, 29)}
            end={dec(2)}
            label="Clipped"
            progress={75}
          />
        </GanttRow>
        <GanttRow id="none" label="None">
          <GanttBar id="none" start={dec(3)} end={dec(4)} label="None" />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const half = item(canvasElement, /^Half, .*, 50% done$/)
    const bar = half.querySelector("[data-slot=gantt-bar]")!
    const fill = half.querySelector("[data-slot=gantt-bar-progress]")!
    await expect(fill).toHaveAttribute("aria-hidden", "true")
    await expect(box(fill).width).toBeCloseTo(box(bar).width / 2, 0)
    await expect(box(fill).left).toBeCloseTo(box(bar).left, 0)
    await expect(getComputedStyle(fill).backgroundColor).not.toBe(
      getComputedStyle(bar).backgroundColor
    )
    // 3 of its 4 days are done and 2 of them fall before the range, so
    // 1 of the 2 days shown is filled.
    const clipped = item(canvasElement, /^Clipped, .*75% done/)
    await expect(
      box(clipped.querySelector("[data-slot=gantt-bar-progress]")!).width
    ).toBeCloseTo(
      box(clipped.querySelector("[data-slot=gantt-bar]")!).width / 2,
      0
    )
    const none = item(canvasElement, /^None, /)
    await expect(
      none.querySelector("[data-slot=gantt-bar-progress]")
    ).toBeNull()
    await expect(none).not.toHaveTextContent("done")
  },
}

export const ProgressLabel: Story = {
  render: () => (
    <Gantt
      start={dec(1)}
      end={dec(14)}
      locale="th"
      today={null}
      progressLabel={(percent) => `เสร็จ ${percent}%`}
    >
      <GanttTimeline>
        <GanttRow id="r" label="งาน">
          <GanttBar
            id="b"
            start={dec(3)}
            end={dec(6)}
            label="งาน"
            progress={40}
          />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    await expect(item(canvasElement, /^งาน, .*, เสร็จ 40%$/)).toBeTruthy()
  },
}

export const ProgressOutOfRangeWarns: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="r" label="Over">
          <GanttBar
            id="over"
            start={dec(3)}
            end={dec(6)}
            label="Over"
            progress={140}
          />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('"over" has progress 140')
    )
    const over = item(canvasElement, /^Over, .*, 100% done$/)
    await expect(
      box(over.querySelector("[data-slot=gantt-bar-progress]")!).width
    ).toBeCloseTo(box(over.querySelector("[data-slot=gantt-bar]")!).width, 0)
  },
}

export const Baseline: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttList title="Tasks" />
      <GanttTimeline>
        <GanttRow id="late" label="Late task">
          <GanttBar id="late" start={dec(4)} end={dec(9)} label="Late task" />
          <GanttBaseline start={dec(3)} end={dec(6)} />
        </GanttRow>
        <GanttRow id="planned" label="Not started">
          <GanttBaseline start={dec(8)} end={dec(10)} variant="brand" />
        </GanttRow>
        <GanttRow id="plain" label="Plain">
          <GanttBar id="plain" start={dec(2)} end={dec(3)} label="Plain" />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const late = item(canvasElement, "Late task")
    const [baseline] = slot(late, "gantt-baseline")
    const bar = late.querySelector("[data-slot=gantt-bar]")!
    await expect(
      Math.abs(box(baseline!).left - dayLeft(canvasElement, 3))
    ).toBeLessThanOrEqual(1)
    await expect(box(baseline!).width).toBe(4 * 40)
    await expect(box(baseline!).top).toBeGreaterThanOrEqual(box(bar).bottom)
    await expect(box(late).height).toBeGreaterThan(
      box(item(canvasElement, "Plain")).height
    )
    await expect(slot(late, "gantt-baseline-name")[0]).toHaveTextContent(
      `Planned, ${rangeText(dec(3), dec(6))}`
    )
    const planned = item(canvasElement, "Not started")
    const [brand] = slot(planned, "gantt-baseline")
    await expect(
      getComputedStyle(brand!).getPropertyValue("--gantt-baseline")
    ).toBe(token("--brand"))
    await expect(slot(planned, "gantt-row-jump")).toHaveLength(0)
  },
}

export const WeekdaysAndDaysOff: Story = {
  render: () => (
    <Gantt
      start={dec(1)}
      end={dec(14)}
      locale="en"
      today={null}
      showWeekdays
      nonWorkingDays={[{ date: dec(10), label: "Founders' day" }]}
    >
      <GanttTimeline>
        <GanttRow id="a" label="Build">
          <GanttBar id="a" start={dec(2)} end={dec(4)} label="Build" />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const units = slot(canvasElement, "gantt-unit")
    const weekday = new Intl.DateTimeFormat("en", { weekday: "short" })
    await expect(
      units[9]!.querySelector("[data-slot=gantt-unit-weekday]")
    ).toHaveTextContent(weekday.format(dec(10)))
    await expect(units[9]).toHaveAttribute("data-non-working")
    await expect(units[9]).toHaveAttribute("title", "Founders' day")
    await expect(units[8]).not.toHaveAttribute("data-non-working")
    const weekends = units.filter((unit) => unit.hasAttribute("data-weekend"))
    await expect(slot(canvasElement, "gantt-day-off")).toHaveLength(
      weekends.length + 1
    )
  },
}

export const BaselineFrame: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttList title="Tasks" />
      <GanttTimeline>
        <GanttRow id="late" label="Late task">
          <GanttBar id="late" start={dec(4)} end={dec(9)} label="Late task" />
          <GanttBaseline start={dec(3)} end={dec(6)} appearance="frame" />
        </GanttRow>
        <GanttRow id="plain" label="Plain">
          <GanttBar id="plain" start={dec(2)} end={dec(3)} label="Plain" />
        </GanttRow>
        <GanttRow id="team" label="Team">
          <GanttBar id="a" start={dec(2)} end={dec(5)} label="Alpha" />
          <GanttBar id="b" start={dec(4)} end={dec(8)} label="Beta" />
          <GanttBaseline
            start={dec(4)}
            end={dec(6)}
            appearance="frame"
            barId="b"
          />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const team = item(canvasElement, "Team")
    const beta = item(canvasElement, /^Beta,/).querySelector(
      "[data-slot=gantt-bar]"
    )!
    const [betaPlan] = slot(team, "gantt-baseline")
    await expect(box(betaPlan!).top).toBe(box(beta).top)
    const late = item(canvasElement, "Late task")
    const [frame] = slot(late, "gantt-baseline")
    const bar = late.querySelector("[data-slot=gantt-bar]")!
    await expect(frame).toHaveAttribute("data-appearance", "frame")
    await expect(
      Math.abs(box(frame!).left - dayLeft(canvasElement, 3))
    ).toBeLessThanOrEqual(1)
    await expect(box(frame!).width).toBe(4 * 40)
    await expect(box(frame!).top).toBe(box(bar).top)
    await expect(
      getComputedStyle(late).gridTemplateRows.split(" ")
    ).toHaveLength(1)
  },
}

export const WidenedBarsTakeTheirOwnLane: Story = {
  render: () => (
    <Gantt
      start={new Date(2026, 9, 1)}
      end={new Date(2027, 2, 31)}
      scale="quarter"
      locale="en"
      today={null}
      style={{ "--gantt-bar-min": "2.5rem" } as CSSProperties}
    >
      <GanttTimeline>
        <GanttRow id="r" label="Reviews">
          <GanttBar id="x" start={dec(3)} label="First review" />
          <GanttBar id="y" start={dec(10)} label="Second review" />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const first = item(canvasElement, /^First review,/)
    const second = item(canvasElement, /^Second review,/)
    await waitFor(() =>
      expect(box(second).top).toBeGreaterThanOrEqual(box(first).bottom)
    )
    const bar = first.querySelector("[data-slot=gantt-bar]")!
    await expect(box(bar).width).toBe(40)
  },
}

export const CustomColours: Story = {
  render: () => (
    <Gantt
      start={dec(1)}
      end={dec(14)}
      locale="en"
      today={null}
      style={{ "--gantt-group": "var(--brand)" } as CSSProperties}
    >
      <GanttList title="Tasks" />
      <GanttTimeline>
        <GanttGroup label="Phase">
          <GanttRow id="a" label="Build">
            <GanttBar id="a" start={dec(2)} end={dec(4)} label="Build" />
          </GanttRow>
        </GanttGroup>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const band = slot(canvasElement, "gantt-group-band")[0]!
    await expect(getComputedStyle(band).getPropertyValue("--gantt-group")).toBe(
      token("--brand")
    )
  },
}

export const HeaderPeriod: Story = {
  render: () => (
    <Gantt
      start={new Date(2026, 10, 30)}
      end={new Date(2026, 11, 20)}
      period="week"
      locale="en"
      today={null}
      label="Weekly timeline"
    >
      <GanttTimeline>
        <GanttRow id="a" label="Short">
          <GanttBar id="a" start={dec(2)} label="Short" />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvasElement }) => {
    const periods = slot(canvasElement, "gantt-period")
    const week = new Intl.DateTimeFormat("en", {
      day: "numeric",
      month: "short",
    })
    await expect(periods.map((cell) => cell.textContent)).toEqual([
      week.formatRange(new Date(2026, 10, 30), dec(6)),
      week.formatRange(dec(7), dec(13)),
      week.formatRange(dec(14), dec(20)),
    ])
  },
}

export const Markers: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttList title="Tasks" />
      <GanttTimeline>
        <GanttMarker id="beta" date={dec(5)} label="Beta" variant="warning">
          <strong>Beta</strong> and store review
        </GanttMarker>
        <GanttMarker id="plain" date={dec(9)} label="Freeze" />
        <GanttMarker id="later" date={dec(30)} label="Outside the range" />
        <GanttRow id="r" label="Design">
          <GanttBar id="b" start={dec(2)} end={dec(8)} label="Design" />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvas, canvasElement }) => {
    const list = canvas.getByRole("list", { name: "Markers" })
    await expect(list).toBeVisible()
    const beta = canvas.getByRole("button", {
      name: `Beta, ${dateText(dec(5))}`,
    })
    const day5 = slot(canvasElement, "gantt-unit")[4]!
    await expect(
      Math.abs(center(box(beta)) - center(box(day5)))
    ).toBeLessThanOrEqual(1)
    await expect(
      canvas.queryByRole("button", { name: /Outside the range/ })
    ).toBeNull()
    const lines = slot(canvasElement, "gantt-marker-line")
    await expect(lines).toHaveLength(2)
    await expect(
      Math.abs(center(box(lines[0]!)) - center(box(day5)))
    ).toBeLessThanOrEqual(1.5)
    await expect(box(lines[0]!).height).toBeGreaterThan(30)
    await expect(
      getComputedStyle(beta).getPropertyValue("--gantt-marker")
    ).toBe(token("--warning"))
    await expect(srItems(canvasElement, "Design")).toHaveLength(1)

    await userEvent.hover(beta)
    await waitFor(() =>
      expect(
        document.querySelector("[data-slot=tooltip-content]")
      ).toHaveTextContent("Beta and store review")
    )
    await userEvent.unhover(beta)
    await userEvent.tab()
    await waitFor(() =>
      expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull()
    )
    const freeze = canvas.getByRole("button", { name: /^Freeze, / })
    freeze.focus()
    await waitFor(() =>
      expect(
        document.querySelector("[data-slot=tooltip-content]")
      ).toHaveTextContent("Freeze")
    )
  },
}

export const MarkersOnlyEmpty: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline>
        <GanttMarker id="beta" date={dec(5)} label="Beta" />
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No items")).toBeVisible()
    await expect(canvas.getByRole("button", { name: /^Beta, / })).toBeVisible()
  },
}

const owners = [
  { id: "design", title: "Design login", owner: "SK" },
  { id: "api", title: "Connect API", owner: undefined },
]

export const ListColumns: Story = {
  render: () => (
    <div className="w-[48rem]">
      <Gantt start={dec(1)} end={dec(31)} locale="en" today={null}>
        <GanttList
          title="Tasks"
          columns={[
            { id: "owner", title: "Owner", width: "6rem" },
            { id: "status", title: "Status" },
          ]}
        />
        <GanttTimeline>
          {owners.map((task, index) => (
            <GanttRow
              key={task.id}
              id={task.id}
              label={task.title}
              cells={{
                owner: task.owner ? (
                  <Avatar size="sm">
                    <AvatarFallback>{task.owner}</AvatarFallback>
                  </Avatar>
                ) : (
                  "Unassigned"
                ),
                status: "Open",
              }}
            >
              <GanttBar
                id={task.id}
                start={dec(3 + index)}
                end={dec(6 + index)}
                label={task.title}
              />
            </GanttRow>
          ))}
          <GanttRow id="idle" label="Idle" cells={{ owner: "Nobody" }} />
        </GanttTimeline>
      </Gantt>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const root = canvas.getByRole("region", { name: "Timeline" })
    const titles = slot(canvasElement, "gantt-column-title")
    await expect(titles.map((title) => title.textContent)).toEqual([
      "Owner",
      "Status",
    ])
    await expect(box(titles[0]!).width).toBe(96)
    await expect(box(titles[1]!).width).toBe(128)
    const corner = slot(canvasElement, "gantt-corner")[0]!
    await expect(box(corner).width).toBe(256 + 96 + 128)
    const row = item(canvasElement, "Design login")
    const cells = slot(row, "gantt-row-cell")
    await expect(cells.map((cell) => cell.dataset.column)).toEqual([
      "owner",
      "status",
    ])
    await expect(
      Math.abs(box(cells[0]!).left - box(titles[0]!).left)
    ).toBeLessThanOrEqual(1)
    await expect(cells[1]).toHaveTextContent("Open")
    await expect(item(canvasElement, "Connect API")).toHaveTextContent(
      "Unassigned"
    )
    const idle = canvasElement.querySelector("[data-row-id=idle]")!
    const idleCell = slot(idle as HTMLElement, "gantt-row-cell")[0]!
    await expect(idleCell).toHaveTextContent("Nobody")
    await expect(idleCell.closest("[aria-hidden=true]")).toBeNull()
    await expect(
      slot(idle as HTMLElement, "gantt-row-cell")[1]
    ).toBeEmptyDOMElement()
    const bar = slot(canvasElement, "gantt-bar")[0]!
    await expect(box(bar).left).toBeGreaterThanOrEqual(box(corner).right - 1)
    const left = box(cells[0]!).left
    root.scrollLeft = 300
    await waitFor(() => expect(box(cells[0]!).left).toBe(left))
  },
}

export const GroupDates: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttList title="Phases" />
      <GanttTimeline>
        <GanttGroup label="Phase 1" start={dec(2)} end={dec(10)}>
          <GanttRow id="design" label="Design">
            <GanttBar id="design" start={dec(4)} end={dec(5)} label="Design" />
          </GanttRow>
        </GanttGroup>
        <GanttGroup label="Phase 2">
          <GanttRow id="build" label="Build">
            <GanttBar id="build" start={dec(8)} end={dec(9)} label="Build" />
          </GanttRow>
        </GanttGroup>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvas, canvasElement }) => {
    const [own, computed] = slot(canvasElement, "gantt-group-band")
    await expect(
      Math.abs(box(own!).left - dayLeft(canvasElement, 2))
    ).toBeLessThanOrEqual(1)
    await expect(box(own!).width).toBe(9 * 40)
    await expect(box(computed!).width).toBe(2 * 40)
    await expect(
      canvas.getByRole("button", { name: "Phase 1" })
    ).toHaveAccessibleDescription(rangeText(dec(2), dec(10)))
    await expect(
      canvas.getByRole("button", { name: "Phase 2" })
    ).not.toHaveAttribute("aria-describedby")
  },
}

function tooltip() {
  return document.querySelector("[data-slot=tooltip-content]")
}

export const BarTooltip: Story = {
  args: { onClick: fn() },
  render: (args) => (
    <Gantt start={dec(1)} end={dec(7)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="r1" label="Design">
          <GanttBar
            id="plain"
            start={dec(2)}
            label="Design"
            end={dec(2)}
            tooltip={
              <>
                <strong>Design</strong> with Mali
              </>
            }
          >
            Design
          </GanttBar>
        </GanttRow>
        <GanttRow id="r2" label="Build">
          <GanttBar
            id="open"
            start={dec(3)}
            end={dec(4)}
            label="Build"
            tooltip="Build the API"
            onClick={args.onClick as () => void}
          >
            Build
          </GanttBar>
        </GanttRow>
        <GanttRow id="r3" label="Ship">
          <GanttBar id="none" start={dec(5)} end={dec(6)} label="Ship">
            Ship
          </GanttBar>
          <GanttBar
            id="blank"
            start={dec(7)}
            end={dec(7)}
            label="Blank"
            tooltip=""
          />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const [plain, open, none, blank] = slot(canvasElement, "gantt-bar")
    await expect(plain!.tagName).toBe("DIV")
    await expect(plain).toHaveAttribute("data-variant", "neutral")
    await expect(srItems(canvasElement, /^Design, /)).toHaveLength(1)

    await userEvent.hover(plain!)
    await waitFor(() => expect(tooltip()).toHaveTextContent("Design with Mali"))
    await userEvent.unhover(plain!)
    await waitFor(() => expect(tooltip()).toBeNull())

    const button = canvas.getByRole("button", {
      name: `Build, ${rangeText(dec(3), dec(4))}`,
    })
    await expect(button).toBe(open)
    button.focus()
    await waitFor(() => expect(tooltip()).toHaveTextContent("Build the API"))
    await userEvent.keyboard("{Enter}")
    await expect(args.onClick).toHaveBeenCalledOnce()
    button.blur()
    await waitFor(() => expect(tooltip()).toBeNull())

    for (const bar of [none!, blank!]) {
      await userEvent.hover(bar)
      await new Promise((resolve) => setTimeout(resolve, 800))
      await expect(tooltip()).toBeNull()
      await userEvent.unhover(bar)
    }
  },
}

const manyRows = Array.from({ length: 300 }, (_, index) => ({
  id: `task-${index + 1}`,
  name: `Task ${index + 1}`,
  start: dec(1 + (index % 10)),
}))

export const VirtualizedRows: Story = {
  args: { onClick: fn() },
  render: (args) => (
    <Gantt
      start={dec(1)}
      end={dec(14)}
      locale="en"
      today={null}
      virtualized
      className="h-80"
    >
      <GanttList title="Tasks" columns={[{ id: "owner", title: "Owner" }]} />
      <GanttTimeline>
        <GanttGroup label="Sprint">
          {manyRows.map((task) => (
            <GanttRow
              key={task.id}
              id={task.id}
              label={task.name}
              cells={{ owner: "Mali" }}
            >
              <GanttBar
                id={task.id}
                start={task.start}
                end={task.start}
                label={task.name}
                onClick={args.onClick as () => void}
              >
                {task.name}
              </GanttBar>
            </GanttRow>
          ))}
        </GanttGroup>
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvas, canvasElement }) => {
    const root = canvas.getByRole("region", { name: "Timeline" })
    await expect(root).toHaveAttribute("data-virtualized")
    const rows = slot(canvasElement, "gantt-row")
    await expect(rows).toHaveLength(300)
    const first = rows[0]!
    const last = rows.at(-1)!
    const names = () =>
      slot(canvasElement, "gantt-bar-text").map((bar) => bar.textContent)

    await waitFor(() => expect(names()).toContain("Task 1"))
    await expect(first).not.toHaveAttribute("data-offscreen")
    await expect(last).toHaveAttribute("data-offscreen")
    await expect(slot(last, "gantt-row-label")).toHaveLength(0)
    await expect(slot(last, "gantt-row-name")[0]).toHaveTextContent("Task 300")
    const shown = slot(canvasElement, "gantt-bar").length
    await expect(shown).toBeGreaterThan(5)
    await expect(shown).toBeLessThan(60)
    await expect(rows[150]).toHaveAttribute("data-offscreen")
    await expect(box(rows[150]!).height).toBe(box(first).height)
    const height = root.scrollHeight

    root.scrollTop = root.scrollHeight
    await waitFor(() => expect(names()).toContain("Task 300"))
    await waitFor(() => expect(names()).not.toContain("Task 1"))
    await expect(first).toHaveAttribute("data-offscreen")
    await expect(slot(canvasElement, "gantt-bar").length).toBeLessThan(60)
    await expect(root.scrollHeight).toBe(height)
    await expect(slot(last, "gantt-row-cell")[0]).toHaveTextContent("Mali")

    // A focused bar keeps its row while it's scrolled away.
    const focused = canvas.getByRole("button", { name: /^Task 300, / })
    focused.focus()
    root.scrollTop = 0
    await waitFor(() => expect(names()).toContain("Task 1"))
    await expect(focused).toHaveFocus()
    await expect(names()).toContain("Task 300")
  },
}

export const VirtualizedOff: Story = {
  render: () => (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline>
        {manyRows.slice(0, 80).map((task) => (
          <GanttRow key={task.id} id={task.id} label={task.name}>
            <GanttBar
              id={task.id}
              start={task.start}
              end={task.start}
              label={task.name}
            />
          </GanttRow>
        ))}
      </GanttTimeline>
    </Gantt>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole("region", { name: "Timeline" })
    ).not.toHaveAttribute("data-virtualized")
    await expect(slot(canvasElement, "gantt-bar")).toHaveLength(80)
    await expect(
      canvasElement.querySelectorAll("[data-offscreen]")
    ).toHaveLength(0)
  },
}
