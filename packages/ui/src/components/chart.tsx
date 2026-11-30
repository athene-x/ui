"use client"

import {
  createContext,
  useContext,
  type ComponentProps,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from "react"
import {
  Legend as ChartLegend,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  type DefaultLegendContentProps,
  type ResponsiveContainerProps,
  type TooltipContentProps,
  type TooltipValueType,
} from "recharts"

import { cn } from "@athene-x/ui/lib/utils"

type ChartConfig = Record<
  string,
  {
    label?: ReactNode
    icon?: ComponentType
  } & (
    | { color?: string; theme?: never }
    | { color?: never; theme: { light: string; dark: string } }
  )
>

const initialChartDimension = { width: 320, height: 200 }

const ChartContext = createContext<ChartConfig | undefined>(undefined)

function useChart() {
  const config = useContext(ChartContext)
  if (!config)
    throw new Error("Chart details must be rendered within <ChartContainer>.")
  return config
}

type ChartContainerProps = ComponentProps<"div"> & {
  /** Labels, icons, and colors keyed by the series' data keys. */
  config: ChartConfig
  /** Chart dimensions used before the responsive wrapper has been measured. */
  initialDimension?: ResponsiveContainerProps["initialDimension"]
  /** Displays the loading message in the chart area and marks the container busy. */
  loading?: boolean
  loadingLabel?: string
  /** Displays the empty message when the caller has no data to chart. */
  empty?: boolean
  emptyLabel?: string
}

function ChartContainer({
  className,
  children,
  config,
  initialDimension = initialChartDimension,
  style,
  loading,
  loadingLabel = "Loading chart",
  empty,
  emptyLabel = "No data to display",
  ...props
}: ChartContainerProps) {
  const colors: Record<string, string> = {}
  for (const [key, series] of Object.entries(config)) {
    const color = series.theme
      ? `light-dark(${series.theme.light}, ${series.theme.dark})`
      : series.color
    if (!color) continue
    // A CSS custom property name takes any ident characters, including
    // non-ASCII, but not spaces or punctuation such as "." or ":".
    if (/^[\p{L}\p{N}_-]+$/u.test(key)) colors[`--color-${key}`] = color
    else if (process.env.NODE_ENV !== "production")
      console.warn(
        `ChartContainer: no --color-${key} variable was set because "${key}" is not a valid CSS identifier. Use letters, digits, "_" or "-" in config keys.`
      )
  }

  return (
    <ChartContext.Provider value={config}>
      <div
        {...props}
        aria-busy={loading || undefined}
        data-slot="chart"
        className={cn(
          "relative aspect-video min-h-48 w-full min-w-0 text-sm [color-scheme:light] dark:[color-scheme:dark] [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring",
          className
        )}
        style={{ ...colors, ...style }}
      >
        {loading || empty ? (
          <output className="grid size-full place-items-center p-4 text-center text-sm wrap-anywhere text-muted-foreground">
            {loading ? loadingLabel : emptyLabel}
          </output>
        ) : (
          <ResponsiveContainer initialDimension={initialDimension}>
            {children}
          </ResponsiveContainer>
        )}
      </div>
    </ChartContext.Provider>
  )
}

function getStringProperty(value: unknown, key: string) {
  if (value && typeof value === "object" && Object.hasOwn(value, key)) {
    const item = (value as Record<string, unknown>)[key]
    if (typeof item === "string") return item
  }
}

function resolveSeries(
  config: ChartConfig,
  item: { payload?: unknown },
  key: string
) {
  const name =
    getStringProperty(item, key) ?? getStringProperty(item.payload, key)
  if (name && Object.hasOwn(config, name)) return config[name]
  if (Object.hasOwn(config, key)) return config[key]
}

type ChartTooltipContentProps = Pick<
  ComponentProps<"div">,
  "className" | "style" | "id"
> &
  Partial<
    Pick<
      TooltipContentProps<TooltipValueType, string | number>,
      | "active"
      | "payload"
      | "label"
      | "labelFormatter"
      | "labelClassName"
      | "formatter"
      | "accessibilityLayer"
    >
  > & {
    /** Adjusts the tooltip padding. */
    size?: "sm" | "default"
    indicator?: "dot" | "line" | "dashed"
    hideLabel?: boolean
    hideIndicator?: boolean
    /** Key to read from the tooltip payload to choose each series' display name. */
    nameKey?: string
    /** Key to read from the tooltip payload to choose the heading. */
    labelKey?: string
    /** Locale used to format numerical values. */
    locale?: Intl.LocalesArgument
    /** Overrides the indicator color of every series. */
    color?: string
  }

function ChartTooltipContent({
  active,
  payload,
  label,
  labelClassName,
  labelFormatter,
  formatter,
  accessibilityLayer,
  size = "default",
  indicator = "dot",
  hideLabel,
  hideIndicator,
  nameKey,
  labelKey,
  locale,
  color,
  className,
  style,
  id,
}: ChartTooltipContentProps) {
  const config = useChart()
  const visible = payload?.filter((item) => item.type !== "none")
  if (!active || !visible?.length) return null

  const first = visible[0]!
  const heading = labelKey
    ? resolveSeries(config, first, labelKey)?.label
    : typeof label === "string" && Object.hasOwn(config, label)
      ? (config[label]?.label ?? label)
      : label
  const caption = hideLabel
    ? null
    : labelFormatter
      ? labelFormatter(heading, visible)
      : heading

  return (
    <div
      role={accessibilityLayer ? "status" : undefined}
      id={id}
      style={style}
      data-slot="chart-tooltip"
      className={cn(
        "grid w-max max-w-[min(18rem,calc(100vw-2rem))] gap-2 rounded-lg border-(length:--surface-border-width) border-border bg-popover text-sm wrap-anywhere text-popover-foreground shadow-(--popup-shadow)",
        size === "sm" ? "p-4" : "p-6",
        className
      )}
    >
      {caption != null && (
        <div className={cn("text-base font-semibold", labelClassName)}>
          {caption}
        </div>
      )}
      <dl className="grid gap-2">
        {visible.map((item, index) => {
          const key = nameKey ?? String(item.dataKey ?? item.name ?? "")
          const series = resolveSeries(config, item, key)
          const name = series?.label ?? item.name ?? key
          const itemColor =
            color ?? getStringProperty(item.payload, "fill") ?? item.color
          const Icon = series?.icon
          const custom =
            item.value != null && item.name != null
              ? formatter?.(item.value, item.name, item, index, visible)
              : undefined
          const customPair = Array.isArray(custom) && custom.length === 2

          return (
            <div
              key={item.graphicalItemId || index}
              className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"
            >
              <dt className="flex min-w-0 flex-1 items-center gap-2 text-muted-foreground">
                {!hideIndicator && (
                  <span
                    aria-hidden="true"
                    className="inline-flex shrink-0 items-center [&_svg]:size-3"
                  >
                    {Icon ? (
                      <Icon />
                    ) : (
                      <span
                        data-slot="chart-indicator"
                        className={cn(
                          "block rounded-[2px] [--indicator-color:var(--muted-foreground)]",
                          indicator === "dot" &&
                            "size-2.5 bg-(--indicator-color)",
                          indicator === "line" &&
                            "h-3 w-1 bg-(--indicator-color)",
                          indicator === "dashed" &&
                            "h-3 border-s-2 border-dashed border-(--indicator-color)"
                        )}
                        style={
                          itemColor
                            ? ({
                                "--indicator-color": itemColor,
                              } as CSSProperties)
                            : undefined
                        }
                      />
                    )}
                  </span>
                )}
                <span className="min-w-0">{customPair ? custom[1] : name}</span>
              </dt>
              <dd className="ms-auto font-medium tabular-nums">
                {customPair
                  ? custom[0]
                  : (custom ??
                    (typeof item.value === "number"
                      ? item.value.toLocaleString(locale)
                      : item.value?.toString()))}
                {item.unit}
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}

type ChartLegendContentProps = Pick<
  ComponentProps<"ul">,
  "className" | "style" | "id" | "aria-label"
> &
  Pick<DefaultLegendContentProps, "payload" | "verticalAlign" | "formatter"> & {
    /** Hides the colored marker or configured series icon. */
    hideIcon?: boolean
    /** Key to read from the legend payload to choose each series' label. */
    nameKey?: string
  }

function ChartLegendContent({
  className,
  payload,
  verticalAlign = "bottom",
  formatter,
  hideIcon,
  nameKey,
  style,
  id,
  "aria-label": legendLabel,
}: ChartLegendContentProps) {
  const config = useChart()
  const visible = payload?.filter((item) => item.type !== "none")
  if (!visible?.length) return null

  return (
    <ul
      id={id}
      style={style}
      aria-label={legendLabel}
      data-slot="chart-legend"
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm wrap-anywhere text-muted-foreground",
        verticalAlign === "top" ? "pb-3" : "pt-3",
        className
      )}
    >
      {visible.map((item, index) => {
        const key = nameKey ?? String(item.dataKey ?? item.value ?? "")
        const series = resolveSeries(config, item, key)
        const Icon = series?.icon
        const label =
          formatter?.(item.value, item, index) ??
          series?.label ??
          item.value ??
          key

        return (
          <li
            key={`${key}-${index}`}
            className="flex min-w-0 items-center gap-2"
          >
            {!hideIcon && (
              <span
                aria-hidden="true"
                className="inline-flex shrink-0 [&_svg]:size-3"
              >
                {Icon ? (
                  <Icon />
                ) : (
                  <span
                    className="size-2.5 rounded-[2px] bg-muted-foreground"
                    style={{ backgroundColor: item.color }}
                  />
                )}
              </span>
            )}
            <span className={cn("min-w-0", item.inactive && "line-through")}>
              {label}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
export {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
}
