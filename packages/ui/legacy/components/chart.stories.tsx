import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, spyOn, userEvent, waitFor, within } from "storybook/test"

import {
  Bar,
  BarChart,
  CartesianGrid,
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  XAxis,
} from "@athene-x/ui/components/chart"

const meta = {
  title: "Components/Chart",
  component: ChartContainer,
  args: { config: {} },
} satisfies Meta<typeof ChartContainer>
export default meta
type Story = StoryObj<typeof meta>

const config = {
  online: {
    label: "Online",
    theme: { light: "rgb(4 94 138)", dark: "rgb(116 207 238)" },
  },
  store: {
    label: "Store and regional distribution partners",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig

const sales = [
  { month: "Oct", online: 0, store: 8 },
  { month: "Nov", online: 1200, store: 12 },
  { month: "Dec", online: 1500, store: 20 },
]

function SalesChart() {
  return (
    <ChartContainer config={config} className="w-64 max-w-full">
      <BarChart
        data={sales}
        title="Monthly orders"
        desc="Online and store orders for October to December"
      >
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" />
        <ChartTooltip
          isAnimationActive={false}
          content={
            <ChartTooltipContent size="sm" indicator="dashed" locale="en-US" />
          }
        />
        <ChartLegend
          content={<ChartLegendContent aria-label="Order channels" />}
        />
        <Bar
          dataKey="online"
          fill="var(--color-online)"
          isAnimationActive={false}
        />
        <Bar
          dataKey="store"
          fill="var(--color-store)"
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  )
}

export const Keyboard: Story = {
  render: () => <SalesChart />,
  play: async ({ canvas }) => {
    const chart = await canvas.findByRole("application", {
      name: "Monthly orders",
    })
    const legend = await canvas.findByRole("list", { name: "Order channels" })
    await expect(legend).toHaveTextContent(
      "Store and regional distribution partners"
    )
    await expect(getComputedStyle(legend).flexWrap).toBe("wrap")
    await waitFor(() => expect(chart.getBoundingClientRect().width).toBe(256))
    await userEvent.tab()
    await expect(chart).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    const tooltip = await canvas.findByRole("status")
    await expect(tooltip).toHaveTextContent("1,200")
    await expect(tooltip).toHaveTextContent("Nov")
    await expect(getComputedStyle(tooltip).paddingInlineStart).toBe("16px")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(tooltip).not.toBeVisible())
  },
}

export const LoadingAndEmpty: Story = {
  render: () => (
    <div className="grid w-48 gap-2">
      <ChartContainer config={{}} loading loadingLabel="กำลังโหลดข้อมูล" />
      <ChartContainer config={{}} empty emptyLabel="ไม่มีข้อมูล" />
    </div>
  ),
  play: async ({ canvas }) => {
    const loading = canvas.getByText("กำลังโหลดข้อมูล")
    const empty = canvas.getByText("ไม่มีข้อมูล")
    await expect(loading).toHaveRole("status")
    await expect(empty).toHaveRole("status")
    await expect(loading.parentElement).toHaveAttribute("aria-busy", "true")
    await expect(empty.parentElement).not.toHaveAttribute("aria-busy", "true")
    await expect(getComputedStyle(empty).paddingTop).toBe("16px")
    await expect(canvas.queryByRole("application")).toBeNull()
  },
}

function documentTheme(theme: "bold" | "soft" | "editorial") {
  return () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = theme
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  }
}

const thaiConfig = {
  ยอดขาย: { label: "ยอดขาย", color: "rgb(4 94 138)" },
} satisfies ChartConfig

export const ThaiSeriesKey: Story = {
  render: () => (
    <ChartContainer config={thaiConfig} className="w-64 max-w-full">
      <BarChart data={[{ เดือน: "ต.ค.", ยอดขาย: 8 }]} title="ยอดขายรายเดือน">
        <XAxis dataKey="เดือน" />
        <Bar
          dataKey="ยอดขาย"
          fill="var(--color-ยอดขาย)"
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  ),
  play: async ({ canvas }) => {
    const chart = await canvas.findByRole("application", {
      name: "ยอดขายรายเดือน",
    })
    const bar = chart.querySelector('[fill="var(--color-ยอดขาย)"]')!
    await expect(getComputedStyle(bar).fill).toBe("rgb(4, 94, 138)")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => <SalesChart />,
  play: async ({ canvas }) => {
    const chart = await canvas.findByRole("application", {
      name: "Monthly orders",
    })
    const bar = chart.querySelector('[fill="var(--color-online)"]')!
    await expect(getComputedStyle(bar).fill).toBe("rgb(116, 207, 238)")
    await userEvent.tab()
    await userEvent.keyboard("{ArrowRight}")
    const tooltip = await canvas.findByRole("status")
    const indicator = tooltip.querySelector('[data-slot="chart-indicator"]')!
    await expect(document.documentElement).toHaveClass("dark")
    await expect(getComputedStyle(tooltip).boxShadow).not.toBe("none")
    await expect(getComputedStyle(indicator).borderInlineStartStyle).toBe(
      "dashed"
    )
    await expect(within(tooltip).getByText("Online")).toBeVisible()
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}

export const InvalidSeriesKey: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <ChartContainer
      config={{
        "net sales": { color: "rgb(200 30 30)" },
        total: { color: "rgb(4 94 138)" },
        untinted: { label: "No color" },
      }}
      empty
    />
  ),
  play: async ({ canvas }) => {
    const chart = canvas
      .getByText("No data to display")
      .closest<HTMLElement>('[data-slot="chart"]')!
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('"net sales" is not a valid CSS identifier')
    )
    await expect(chart.style.getPropertyValue("--color-total")).toBe(
      "rgb(4 94 138)"
    )
    await expect(chart.style.getPropertyValue("--color-untinted")).toBe("")
    await expect(chart.getAttribute("style")).not.toContain("net sales")
  },
}

export const CustomFormatting: Story = {
  render: () => (
    <ChartContainer config={config} className="w-64 max-w-full">
      <BarChart data={sales} title="Monthly orders">
        <XAxis dataKey="month" />
        <ChartTooltip
          isAnimationActive={false}
          defaultIndex={1}
          content={
            <ChartTooltipContent
              hideIndicator
              labelFormatter={(label) => `Month: ${label}`}
              formatter={(value, name) => [`${value} orders`, `${name} sales`]}
            />
          }
        />
        <ChartLegend
          content={
            <ChartLegendContent
              hideIcon
              formatter={(value) => `Channel: ${value}`}
            />
          }
        />
        <Bar
          dataKey="online"
          fill="var(--color-online)"
          unit=" pcs"
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  ),
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole("application", { name: "Monthly orders" })
    const tooltip = await waitFor(() => {
      const node = canvasElement.querySelector<HTMLElement>(
        '[data-slot="chart-tooltip"]'
      )
      expect(node).not.toBeNull()
      return node!
    })
    await expect(within(tooltip).getByText("Month: Nov")).toBeVisible()
    await expect(within(tooltip).getByRole("term")).toHaveTextContent(
      "online sales"
    )
    await expect(within(tooltip).getByRole("definition")).toHaveTextContent(
      "1200 orders pcs"
    )
    await expect(
      tooltip.querySelector('[data-slot="chart-indicator"]')
    ).toBeNull()
    await expect(getComputedStyle(tooltip).paddingInlineStart).toBe("24px")

    const legend = canvasElement.querySelector('[data-slot="chart-legend"]')!
    await expect(legend).toHaveTextContent("Channel: online")
    await expect(legend.querySelector("[aria-hidden]")).toBeNull()
  },
}
