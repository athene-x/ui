import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@athene-x/ui/components/chart"

const data = [
  { month: "January", desktop: 186, mobile: 80 },
  { month: "February", desktop: 305, mobile: 200 },
  { month: "March", desktop: 237, mobile: 120 },
  { month: "April", desktop: 73, mobile: 190 },
]

const config = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
  mobile: { label: "Mobile", color: "var(--chart-2)" },
} satisfies ChartConfig

function Bars({ children }: { children?: React.ReactNode }) {
  return (
    <BarChart accessibilityLayer data={data}>
      <CartesianGrid vertical={false} />
      <XAxis
        dataKey="month"
        tickLine={false}
        tickMargin={10}
        axisLine={false}
        tickFormatter={(value) => value.slice(0, 3)}
      />
      {/* Room above the tallest bar for the tooltip. */}
      <YAxis hide domain={[0, 800]} />
      {children}
      <Bar
        dataKey="desktop"
        fill="var(--color-desktop)"
        radius={4}
        isAnimationActive={false}
      />
      <Bar
        dataKey="mobile"
        fill="var(--color-mobile)"
        radius={4}
        isAnimationActive={false}
      />
    </BarChart>
  )
}

// `loading` and `empty` on ChartContainer: a status in place of the chart,
// with `loadingLabel` and `emptyLabel` as its text.
export function LoadingAndEmpty() {
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Visitors</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={config} loading>
            <Bars />
          </ChartContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Refunds</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={config}
            empty
            emptyLabel="No refunds this quarter"
          >
            <Bars />
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  )
}

// `spacing="sm"` on ChartTooltipContent: a tighter tooltip, beside the
// default, shown on February above the bars.
export function CompactTooltip() {
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      {(["default", "sm"] as const).map((spacing) => (
        <Card key={spacing}>
          <CardHeader>
            <CardTitle>{spacing === "sm" ? "Compact" : "Default"}</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={config}>
              <Bars>
                <ChartTooltip
                  cursor={false}
                  defaultIndex={1}
                  active
                  position={{ y: 0 }}
                  isAnimationActive={false}
                  content={<ChartTooltipContent spacing={spacing} />}
                />
              </Bars>
            </ChartContainer>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

// `itemFormatter` on ChartLegendContent: the text of each legend entry, in
// place of the label from the config.
export function LegendLabels() {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Visitors by device</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config}>
          <Bars>
            <ChartLegend
              content={
                <ChartLegendContent
                  itemFormatter={(value) =>
                    value === "desktop" ? "Desktop visitors" : "Mobile visitors"
                  }
                />
              }
            />
          </Bars>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
