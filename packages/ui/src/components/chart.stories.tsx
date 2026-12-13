import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import * as RechartsPrimitive from "recharts"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Pie,
  PieChart,
  type TooltipValueType,
  XAxis,
} from "recharts"
import { expect, userEvent, waitFor, within } from "storybook/test"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartStyle,
  ChartTooltip,
  ChartTooltipContent,
} from "@athene-x/ui/components/chart"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  silenceWarnings,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Chart",
  component: ChartContainer,
} satisfies Meta<typeof ChartContainer>

export default meta
type Story = StoryObj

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

function SalesBars() {
  return (
    <BarChart
      data={sales}
      title="Monthly orders"
      desc="Online and store orders for October to December"
    >
      <CartesianGrid vertical={false} />
      <XAxis dataKey="month" />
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
  )
}

/** The element recharts puts the tooltip's content in. */
function tooltipIn(root: HTMLElement) {
  return root.querySelector<HTMLElement>(".recharts-tooltip-wrapper")!
}

function legendIn(root: HTMLElement) {
  return root.querySelector<HTMLElement>(".recharts-legend-wrapper")!
}

export const Keyboard: Story = {
  render: () => (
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
            <ChartTooltipContent
              spacing="sm"
              indicator="dashed"
              locale="en-US"
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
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
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const chart = await canvas.findByRole("application", {
      name: "Monthly orders",
    })
    await waitFor(() => expect(chart.getBoundingClientRect().width).toBe(256))
    await expect(legendIn(canvasElement)).toHaveTextContent(
      "Store and regional distribution partners"
    )
    await userEvent.tab()
    await expect(chart).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    const value = await canvas.findByText("1,200")
    const tooltip = tooltipIn(canvasElement)
    await expect(tooltip).toContainElement(value)
    await waitFor(() => expect(value).toBeVisible())
    await expect(within(tooltip).getByText("Nov")).toBeVisible()
    await expect(
      getComputedStyle(tooltip.firstElementChild!).paddingInlineStart
    ).toBe("8px")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(value).not.toBeVisible())
    // Hidden, not replaced: recharts keeps the content mounted.
    await expect(value).toBeInTheDocument()
  }),
}

export const CustomFormatting: Story = {
  render: () => (
    <div className="grid w-64 gap-4">
      <ChartContainer config={config} data-testid="on-content">
        <BarChart data={sales} title="Formatted orders">
          <XAxis dataKey="month" />
          <ChartTooltip
            isAnimationActive={false}
            defaultIndex={1}
            content={
              <ChartTooltipContent
                labelFormatter={(label) => `Month: ${label}`}
                formatter={(value, name) => (
                  <span>
                    {String(value)} {name} orders
                  </span>
                )}
              />
            }
          />
          <ChartLegend
            content={
              <ChartLegendContent
                itemFormatter={(value) => `Channel: ${value}`}
              />
            }
          />
          <Bar
            dataKey="online"
            fill="var(--color-online)"
            isAnimationActive={false}
          />
        </BarChart>
      </ChartContainer>
      <ChartContainer config={config} data-testid="on-legend">
        <BarChart data={sales} title="Orders by channel">
          <ChartLegend
            formatter={(value) => `From recharts: ${value}`}
            content={<ChartLegendContent />}
          />
          <Bar
            dataKey="online"
            fill="var(--color-online)"
            isAnimationActive={false}
          />
        </BarChart>
      </ChartContainer>
      <ChartContainer config={config} data-testid="no-formatter">
        <BarChart data={sales} title="Orders by channel, unformatted">
          <ChartLegend content={<ChartLegendContent />} />
          <Bar
            dataKey="online"
            fill="var(--color-online)"
            isAnimationActive={false}
          />
        </BarChart>
      </ChartContainer>
      <ChartContainer config={config} data-testid="returns-nothing">
        <BarChart data={sales} title="Orders without a formatter result">
          <ChartLegend
            content={<ChartLegendContent itemFormatter={() => undefined} />}
          />
          <Bar
            dataKey="online"
            fill="var(--color-online)"
            isAnimationActive={false}
          />
        </BarChart>
      </ChartContainer>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    // Upstream's legend does not read `formatter`: passed to ChartLegend, it
    // changes nothing.
    const plain = legendIn(canvas.getByTestId("no-formatter"))
    await waitFor(() => expect(plain).toHaveTextContent("Online"))
    await waitFor(() =>
      expect(legendIn(canvas.getByTestId("on-legend")).innerHTML).toBe(
        plain.innerHTML
      )
    )
    const first = canvas.getByTestId("on-content")
    await waitFor(() =>
      expect(within(first).getByText("Month: Nov")).toBeVisible()
    )
    await expect(tooltipIn(first)).toHaveTextContent("1200 online orders")
    await expect(
      getComputedStyle(tooltipIn(first).firstElementChild!).paddingInlineStart
    ).toBe("10px")
    await waitFor(() =>
      expect(legendIn(first)).toHaveTextContent("Channel: online")
    )
    await waitFor(() =>
      expect(legendIn(canvas.getByTestId("returns-nothing"))).toHaveTextContent(
        "Online"
      )
    )
  }),
}

/** A tooltip's rows as recharts passes them, so no chart has to be hovered. */
const rows = [
  {
    dataKey: "online",
    name: "online",
    value: 1200,
    color: "rgb(4 94 138)",
    graphicalItemId: "online",
    payload: { month: "Nov" },
  },
  {
    dataKey: "store",
    name: "store",
    value: 12,
    color: "rgb(138 94 4)",
    graphicalItemId: "store",
    payload: { month: "Nov" },
  },
]

const entries = [
  { value: "online", dataKey: "online", color: "rgb(4 94 138)" },
  { value: "store", dataKey: "store", color: "rgb(138 94 4)" },
]

/**
 * A container that holds content parts without a chart. The responsive
 * wrapper renders nothing into a box without a height, and gives its children
 * no width, so both are set: each content element is `w-64` itself.
 */
const STATIC = "aspect-auto w-64"

export const NumberLocale: Story = {
  render: () => (
    <ChartContainer config={config} className={cn(STATIC, "h-64")}>
      <div className="grid w-64 gap-2">
        <div data-testid="de">
          <ChartTooltipContent
            active
            payload={[rows[0]!]}
            label="Nov"
            locale="de-DE"
          />
        </div>
        <div data-testid="bare">
          <ChartTooltipContent active payload={[rows[0]!]} label="Nov" />
        </div>
      </div>
    </ChartContainer>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const german = within(await canvas.findByTestId("de"))
    const bare = within(canvas.getByTestId("bare"))
    await expect(german.getByText("1.200")).toBeVisible()
    await expect(bare.queryByText("1.200")).toBeNull()
    await expect(bare.getByText((1200).toLocaleString())).toBeVisible()
  }),
}

export const LoadingAndEmpty: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      {(
        [
          ["loading", { loading: true }],
          ["empty", { empty: true }],
          ["both", { loading: true, empty: true }],
          ["named", { loading: true, loadingLabel: "กำลังโหลดข้อมูล" }],
          ["named-empty", { empty: true, emptyLabel: "ไม่มีข้อมูล" }],
          ["plain", {}],
        ] as const
      ).map(([id, props]) => (
        <ChartContainer key={id} data-testid={id} config={config} {...props}>
          <SalesBars />
        </ChartContainer>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const plain = canvas.getByTestId("plain")
    await waitFor(() =>
      expect(within(plain).getByRole("application")).toBeVisible()
    )
    await expect(within(plain).queryByRole("status")).toBeNull()
    await expect(plain).not.toHaveAttribute("aria-busy")
    for (const [id, text, busy] of [
      ["loading", "Loading chart", true],
      ["empty", "No data to display", false],
      ["both", "Loading chart", true],
      ["named", "กำลังโหลดข้อมูล", true],
      ["named-empty", "ไม่มีข้อมูล", false],
    ] as const) {
      const container = canvas.getByTestId(id)
      const status = within(container).getByRole("status")
      await expect(status).toHaveTextContent(text)
      await expect(status).toHaveAttribute("data-slot", "chart-status")
      await expect(getComputedStyle(status).paddingTop).toBe("16px")
      await expect(within(container).queryByRole("application")).toBeNull()
      if (busy) await expect(container).toHaveAttribute("aria-busy", "true")
      else await expect(container).not.toHaveAttribute("aria-busy")
    }
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const chart = await canvas.findByRole("application", {
      name: "ยอดขายรายเดือน",
    })
    await waitFor(async () => {
      const bar = chart.querySelector('[fill="var(--color-ยอดขาย)"]')!
      await expect(getComputedStyle(bar).fill).toBe("rgb(4, 94, 138)")
    })
  }),
}

export const InvalidSeriesKey: Story = {
  beforeEach: silenceWarnings,
  render: () => (
    <ChartContainer
      config={{
        "net sales": { color: "rgb(200 30 30)" },
        "a.b": { theme: { light: "rgb(200 30 30)", dark: "white" } },
        "no colour": { label: "No colour" },
        ต้นทุน: { color: "rgb(4 94 138)" },
        "total_2-x": { color: "rgb(4 94 138)" },
      }}
      empty
      data-testid="chart"
    >
      <SalesBars />
    </ChartContainer>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const warned = (key: string) =>
      expect.stringContaining(`"${key}" is not a valid CSS identifier`)
    await expect(console.warn).toHaveBeenCalledWith(warned("net sales"))
    await expect(console.warn).toHaveBeenCalledWith(warned("a.b"))
    for (const key of ["no colour", "ต้นทุน", "total_2-x"]) {
      await expect(console.warn).not.toHaveBeenCalledWith(warned(key))
    }
    // A key with a Thai tone mark has its colour; a warned one has none.
    const style = getComputedStyle(canvas.getByTestId("chart"))
    await expect(style.getPropertyValue("--color-ต้นทุน")).toBe("rgb(4 94 138)")
    await expect(style.getPropertyValue("--color-net sales")).toBe("")
    await expect(style.getPropertyValue("--color-a.b")).toBe("")
  }),
}

type TooltipNameType = number | string
type ChartContextProps = {
  config: ChartConfig
}

/* oxlint-disable react-hooks/rules-of-hooks -- a replica's hook is named
   `upstreamUseChart`, the form scripts/replicas.test.ts maps to `useChart`. */
// upstream-replica: chart THEMES INITIAL_DIMENSION ChartContext useChart ChartContainer ChartStyle ChartTooltipContent ChartLegendContent getPayloadConfigFromPayload
const UpstreamTHEMES = { light: "", dark: ".dark" } as const

const UpstreamINITIAL_DIMENSION = { width: 320, height: 200 } as const

const UpstreamChartContext = React.createContext<ChartContextProps | null>(null)

function upstreamUseChart() {
  const context = React.useContext(UpstreamChartContext)

  if (!context) {
    throw new Error(
      "upstreamUseChart must be used within a <UpstreamChartContainer />"
    )
  }

  return context
}

function UpstreamChartContainer({
  id,
  className,
  children,
  config,
  initialDimension = UpstreamINITIAL_DIMENSION,
  ...props
}: React.ComponentProps<"div"> & {
  config: ChartConfig
  children: React.ComponentProps<
    typeof RechartsPrimitive.ResponsiveContainer
  >["children"]
  initialDimension?: {
    width: number
    height: number
  }
}) {
  const uniqueId = React.useId()
  const chartId = `chart-${id ?? uniqueId.replace(/:/g, "")}`

  return (
    <UpstreamChartContext.Provider value={{ config }}>
      <div
        data-slot="chart"
        data-chart={chartId}
        className={cn(
          "cn-chart flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden",
          className
        )}
        {...props}
      >
        <UpstreamChartStyle id={chartId} config={config} />
        <RechartsPrimitive.ResponsiveContainer
          initialDimension={initialDimension}
        >
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </UpstreamChartContext.Provider>
  )
}

const UpstreamChartStyle = ({
  id,
  config,
}: {
  id: string
  config: ChartConfig
}) => {
  const colorConfig = Object.entries(config).filter(
    ([, config]) => config.theme ?? config.color
  )

  if (!colorConfig.length) {
    return null
  }

  return (
    <style
      dangerouslySetInnerHTML={{
        __html: Object.entries(UpstreamTHEMES)
          .map(
            ([theme, prefix]) => `
${prefix} [data-chart=${id}] {
${colorConfig
  .map(([key, itemConfig]) => {
    const color =
      itemConfig.theme?.[theme as keyof typeof itemConfig.theme] ??
      itemConfig.color
    return color ? `  --color-${key}: ${color};` : null
  })
  .join("\n")}
}
`
          )
          .join("\n"),
      }}
    />
  )
}

function UpstreamChartTooltipContent({
  active,
  payload,
  className,
  indicator = "dot",
  hideLabel = false,
  hideIndicator = false,
  label,
  labelFormatter,
  labelClassName,
  formatter,
  color,
  nameKey,
  labelKey,
}: React.ComponentProps<typeof RechartsPrimitive.Tooltip> &
  React.ComponentProps<"div"> & {
    hideLabel?: boolean
    hideIndicator?: boolean
    indicator?: "line" | "dot" | "dashed"
    nameKey?: string
    labelKey?: string
  } & Omit<
    RechartsPrimitive.DefaultTooltipContentProps<
      TooltipValueType,
      TooltipNameType
    >,
    "accessibilityLayer"
  >) {
  const { config } = upstreamUseChart()

  const tooltipLabel = React.useMemo(() => {
    if (hideLabel || !payload?.length) {
      return null
    }

    const [item] = payload
    const key = `${labelKey ?? item?.dataKey ?? item?.name ?? "value"}`
    const itemConfig = upstreamGetPayloadConfigFromPayload(config, item, key)
    const value =
      !labelKey && typeof label === "string"
        ? (config[label]?.label ?? label)
        : itemConfig?.label

    if (labelFormatter) {
      return (
        <div className={cn("font-medium", labelClassName)}>
          {labelFormatter(value, payload)}
        </div>
      )
    }

    if (!value) {
      return null
    }

    return <div className={cn("font-medium", labelClassName)}>{value}</div>
  }, [
    label,
    labelFormatter,
    payload,
    hideLabel,
    labelClassName,
    config,
    labelKey,
  ])

  if (!active || !payload?.length) {
    return null
  }

  const nestLabel = payload.length === 1 && indicator !== "dot"

  return (
    <div
      className={cn("cn-chart-tooltip grid min-w-32 items-start", className)}
    >
      {!nestLabel ? tooltipLabel : null}
      <div className="grid gap-1.5">
        {payload
          .filter((item) => item.type !== "none")
          .map((item, index) => {
            const key = `${nameKey ?? item.name ?? item.dataKey ?? "value"}`
            const itemConfig = upstreamGetPayloadConfigFromPayload(
              config,
              item,
              key
            )
            const indicatorColor = color ?? item.payload?.fill ?? item.color

            return (
              <div
                key={index}
                className={cn(
                  "flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5 [&>svg]:text-muted-foreground",
                  indicator === "dot" && "items-center"
                )}
              >
                {formatter && item?.value !== undefined && item.name ? (
                  formatter(item.value, item.name, item, index, item.payload)
                ) : (
                  <>
                    {itemConfig?.icon ? (
                      <itemConfig.icon />
                    ) : (
                      !hideIndicator && (
                        <div
                          className={cn(
                            "shrink-0 rounded-[2px] border-(--color-border) bg-(--color-bg)",
                            {
                              "h-2.5 w-2.5": indicator === "dot",
                              "w-1": indicator === "line",
                              "w-0 border-[1.5px] border-dashed bg-transparent":
                                indicator === "dashed",
                              "my-0.5": nestLabel && indicator === "dashed",
                            }
                          )}
                          style={
                            {
                              "--color-bg": indicatorColor,
                              "--color-border": indicatorColor,
                            } as React.CSSProperties
                          }
                        />
                      )
                    )}
                    <div
                      className={cn(
                        "flex flex-1 justify-between leading-none",
                        nestLabel ? "items-end" : "items-center"
                      )}
                    >
                      <div className="grid gap-1.5">
                        {nestLabel ? tooltipLabel : null}
                        <span className="text-muted-foreground">
                          {itemConfig?.label ?? item.name}
                        </span>
                      </div>
                      {item.value != null && (
                        <span className="font-mono font-medium text-foreground tabular-nums">
                          {typeof item.value === "number"
                            ? item.value.toLocaleString()
                            : String(item.value)}
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            )
          })}
      </div>
    </div>
  )
}

function UpstreamChartLegendContent({
  className,
  hideIcon = false,
  payload,
  verticalAlign = "bottom",
  nameKey,
}: React.ComponentProps<"div"> & {
  hideIcon?: boolean
  nameKey?: string
} & RechartsPrimitive.DefaultLegendContentProps) {
  const { config } = upstreamUseChart()

  if (!payload?.length) {
    return null
  }

  return (
    <div
      className={cn(
        "flex items-center justify-center gap-4",
        verticalAlign === "top" ? "pb-3" : "pt-3",
        className
      )}
    >
      {payload
        .filter((item) => item.type !== "none")
        .map((item, index) => {
          const key = `${nameKey ?? item.dataKey ?? "value"}`
          const itemConfig = upstreamGetPayloadConfigFromPayload(
            config,
            item,
            key
          )

          return (
            <div
              key={index}
              className={cn(
                "flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:text-muted-foreground"
              )}
            >
              {itemConfig?.icon && !hideIcon ? (
                <itemConfig.icon />
              ) : (
                <div
                  className="h-2 w-2 shrink-0 rounded-[2px]"
                  style={{
                    backgroundColor: item.color,
                  }}
                />
              )}
              {itemConfig?.label}
            </div>
          )
        })}
    </div>
  )
}

function upstreamGetPayloadConfigFromPayload(
  config: ChartConfig,
  payload: unknown,
  key: string
) {
  if (typeof payload !== "object" || payload === null) {
    return undefined
  }

  const payloadPayload =
    "payload" in payload &&
    typeof payload.payload === "object" &&
    payload.payload !== null
      ? payload.payload
      : undefined

  let configLabelKey: string = key

  if (
    key in payload &&
    typeof payload[key as keyof typeof payload] === "string"
  ) {
    configLabelKey = payload[key as keyof typeof payload] as string
  } else if (
    payloadPayload &&
    key in payloadPayload &&
    typeof payloadPayload[key as keyof typeof payloadPayload] === "string"
  ) {
    configLabelKey = payloadPayload[
      key as keyof typeof payloadPayload
    ] as string
  }

  return configLabelKey in config ? config[configLabelKey] : config[key]
}
// end upstream-replica
/* oxlint-enable react-hooks/rules-of-hooks */

/**
 * A snapshot where an element that draws nothing (`<style>`, an SVG's
 * `<title>` or `<clipPath>`) keeps its values but not its position, which is
 * the page's corner and so differs from side to side.
 */
function drawn(root: HTMLElement) {
  return snapshot(root).map((part) =>
    part.box[2] || part.box[3] ? part : { ...part, box: [0, 0, 0, 0] }
  )
}

const OURS = {
  Container: ChartContainer,
  Style: ChartStyle,
  Tooltip: ChartTooltipContent,
  Legend: ChartLegendContent,
}

const THEIRS: typeof OURS = {
  Container: UpstreamChartContainer,
  Style: UpstreamChartStyle,
  Tooltip: UpstreamChartTooltipContent,
  Legend: UpstreamChartLegendContent,
}

function Icon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 8 8">
      <circle cx="4" cy="4" r="4" />
    </svg>
  )
}

const iconConfig = {
  online: { label: "Online", color: "rgb(4 94 138)", icon: Icon },
  store: { label: "Store", color: "rgb(138 94 4)" },
} satisfies ChartConfig

type TooltipProps = React.ComponentProps<typeof ChartTooltipContent>

/** Every upstream prop of the tooltip's content. */
const TOOLTIPS: TooltipProps[] = [
  {},
  { indicator: "line" },
  { indicator: "dashed" },
  { indicator: "line", payload: [rows[0]!] },
  { indicator: "dashed", payload: [rows[0]!] },
  { hideLabel: true },
  { hideIndicator: true },
  { labelClassName: "uppercase", color: "rgb(200 30 30)" },
  { labelFormatter: (value) => <>Month: {value}</> },
  { formatter: (value) => <b>{String(value)}</b> },
  { nameKey: "month", labelKey: "online" },
  { className: "w-48" },
  { payload: [rows[0]!, { ...rows[1]!, type: "none" }] },
]

function Parts({ parts }: { parts: typeof OURS }) {
  return (
    <div className="flex flex-col gap-4">
      {[config, iconConfig].map((chartConfig, index) => (
        <parts.Container
          key={index}
          id={`parts-${index}`}
          config={chartConfig}
          className={cn(STATIC, "h-[90rem]")}
        >
          <div className="grid w-64 gap-2">
            {TOOLTIPS.map((props, at) => (
              <parts.Tooltip
                key={at}
                active
                payload={rows}
                label="Nov"
                {...props}
              />
            ))}
            <parts.Legend payload={entries} />
            <parts.Legend payload={entries} verticalAlign="top" />
            <parts.Legend payload={entries} hideIcon />
            <parts.Legend payload={entries} nameKey="value" className="gap-8" />
          </div>
        </parts.Container>
      ))}
    </div>
  )
}

/** The placements the upstream examples use: a card, and a capped square. */
function Placed({ parts }: { parts: typeof OURS }) {
  const series = { online: config.online, store: config.store }
  return (
    <div className="flex flex-col gap-4">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Area</CardTitle>
        </CardHeader>
        <CardContent>
          <parts.Container id="placed-area" config={series}>
            <AreaChart
              accessibilityLayer
              data={sales}
              margin={{ left: 12, right: 12 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} />
              <ChartTooltip
                cursor={false}
                defaultIndex={1}
                isAnimationActive={false}
                content={<parts.Tooltip indicator="line" />}
              />
              <ChartLegend content={<parts.Legend />} />
              <Area
                dataKey="online"
                type="natural"
                fill="var(--color-online)"
                stroke="var(--color-online)"
                isAnimationActive={false}
              />
            </AreaChart>
          </parts.Container>
        </CardContent>
      </Card>
      {/* `w-full` is ours: in vega our style build makes CardContent a flex
          column (a `:has()` rule folded into cn-card-content), where
          `mx-auto` alone leaves a chart no width. */}
      <Card className="w-full">
        <CardContent className="flex-1 pb-0">
          <parts.Container
            id="placed-pie"
            config={series}
            className="mx-auto aspect-square max-h-[250px] w-full"
          >
            <PieChart>
              <ChartTooltip
                cursor={false}
                defaultIndex={0}
                isAnimationActive={false}
                content={<parts.Tooltip hideLabel />}
              />
              <Pie
                data={[
                  { key: "online", visitors: 3, fill: "var(--color-online)" },
                  { key: "store", visitors: 2, fill: "var(--color-store)" },
                ]}
                dataKey="visitors"
                nameKey="key"
                innerRadius={40}
                isAnimationActive={false}
              />
            </PieChart>
          </parts.Container>
        </CardContent>
      </Card>
    </div>
  )
}

/** In every style, upstream props only are upstream's chart. */
export const ChartMatchesUpstream: Story = {
  render: () => (
    <div className="flex gap-4">
      {[OURS, THEIRS].map((parts, index) => {
        const side = index ? "theirs" : "ours"
        return (
          <div key={side} className="flex w-80 flex-col gap-4">
            <div data-testid={`${side}-parts`}>
              <Parts parts={parts} />
            </div>
            <div data-testid={`${side}-placed`}>
              <Placed parts={parts} />
            </div>
          </div>
        )
      })}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours-parts")
    const theirs = canvas.getByTestId("theirs-parts")
    // The content shows once the responsive wrapper has measured.
    await waitFor(async () => {
      for (const root of [ours, theirs]) {
        await expect(
          root.querySelectorAll("[data-slot=chart] .font-medium").length
        ).toBeGreaterThan(20)
      }
    })
    await expectSameSnapshot(drawn(ours), drawn(theirs))
    await expect(ours.innerHTML).toBe(theirs.innerHTML)
    const placed = canvas.getByTestId("ours-placed")
    const replica = canvas.getByTestId("theirs-placed")
    // Both charts of both sides have measured and opened their tooltip.
    await waitFor(async () => {
      for (const root of [placed, replica]) {
        await expect(
          root.querySelectorAll(".recharts-tooltip-wrapper > div")
        ).toHaveLength(2)
      }
      await expectSameSnapshot(drawn(placed), drawn(replica))
    })
  },
}

/**
 * In every style, `spacing="sm"` is one step under upstream's tooltip padding,
 * no prop is upstream's, and the caller's classes win.
 */
export const ChartSpacingInEveryStyle: Story = {
  render: () => {
    const shared = { active: true, payload: rows, label: "Nov" } as const
    return (
      <div className="grid gap-2">
        <UpstreamChartContainer config={config} className={cn(STATIC, "h-24")}>
          <div data-testid="replica" className="w-64">
            <UpstreamChartTooltipContent {...shared} />
          </div>
        </UpstreamChartContainer>
        <ChartContainer config={config} className={cn(STATIC, "h-96")}>
          <div className="grid w-64 gap-2">
            <div data-testid="bare">
              <ChartTooltipContent {...shared} />
            </div>
            <div data-testid="default">
              <ChartTooltipContent {...shared} spacing="default" />
            </div>
            <div data-testid="sm">
              <ChartTooltipContent {...shared} spacing="sm" />
            </div>
            <div data-testid="caller">
              <ChartTooltipContent {...shared} spacing="sm" className="p-4" />
            </div>
          </div>
        </ChartContainer>
      </div>
    )
  },
  play: async ({ canvas }) => {
    await canvas.findByTestId("caller")
    await canvas.findByTestId("replica")
    const tooltip = (id: string) =>
      canvas.getByTestId(id).firstElementChild as HTMLElement
    const padding = (id: string) => {
      const style = getComputedStyle(tooltip(id))
      return [
        style.paddingTop,
        style.paddingRight,
        style.paddingBottom,
        style.paddingLeft,
      ].join(" ")
    }
    await expect(padding("replica")).toBe("6px 10px 6px 10px")
    await expect(padding("bare")).toBe(padding("replica"))
    await expect(padding("default")).toBe(padding("replica"))
    await expect(padding("sm")).toBe("4px 8px 4px 8px")
    await expect(padding("caller")).toBe("16px 16px 16px 16px")
    await expect(tooltip("bare")).not.toHaveAttribute("data-spacing")
    await expect(tooltip("sm")).toHaveAttribute("data-spacing", "sm")
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid gap-4">
      <ChartContainer config={config} loading className="w-64">
        <SalesBars />
      </ChartContainer>
      <ChartContainer config={config} empty className="w-64">
        <SalesBars />
      </ChartContainer>
      <ChartContainer config={config} className={cn(STATIC, "h-[48rem]")}>
        <div className="grid w-64 gap-2">
          {(["default", "sm"] as const).flatMap((spacing) =>
            (["dot", "line", "dashed"] as const).map((indicator) => (
              <ChartTooltipContent
                key={`${spacing}-${indicator}`}
                active
                payload={rows}
                label="Nov"
                spacing={spacing}
                indicator={indicator}
              />
            ))
          )}
          <ChartLegendContent
            payload={entries}
            itemFormatter={(value) => `Channel: ${value}`}
          />
        </div>
      </ChartContainer>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
