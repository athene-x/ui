"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@athene-x/ui/components/chart"

const report = [
  { month: "August", selfServe: 36, sales: 16 },
  { month: "September", selfServe: 58, sales: 22 },
  { month: "October", selfServe: 49, sales: 29 },
  { month: "November", selfServe: 64, sales: 35 },
]

const config = {
  selfServe: { label: "Self-serve", color: "var(--primary)" },
  sales: {
    label: "Sales-assisted",
    theme: { light: "var(--chart-3)", dark: "var(--chart-1)" },
  },
}

export function ChartExample() {
  return (
    <Card>
      <CardHeader>
        <CardTitle render={<h2>Customer signups</h2>} />
        <CardDescription>
          New customers by month and signup channel.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="min-h-56">
          <BarChart
            data={report}
            title="Monthly customer signups"
            desc="Self-serve and sales-assisted signups for August to November"
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="month"
              tickFormatter={(month: string) => month.slice(0, 3)}
              axisLine={false}
              tickLine={false}
            />
            <YAxis width={32} axisLine={false} tickLine={false} />
            <ChartTooltip content={<ChartTooltipContent spacing="sm" />} />
            <ChartLegend
              content={<ChartLegendContent aria-label="Signup channels" />}
            />
            <Bar
              dataKey="selfServe"
              fill="var(--color-selfServe)"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="sales"
              fill="var(--color-sales)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
