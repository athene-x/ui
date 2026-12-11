import type { Meta, StoryObj } from "@storybook/react-vite"
import type * as React from "react"
import { expect } from "storybook/test"

import { Avatar, AvatarFallback } from "@athene-x/ui/components/avatar"
import { Badge } from "@athene-x/ui/components/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  DescriptionList,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
} from "@athene-x/ui/components/description-list"
import { Skeleton } from "@athene-x/ui/components/skeleton"

const meta = {
  title: "Components/DescriptionList",
  component: DescriptionList,
} satisfies Meta<typeof DescriptionList>

export default meta
type Story = StoryObj<typeof meta>

const customer = [
  ["Name", "Jane Cooper"],
  ["Email", "jane@company.com"],
  ["Company", "Company Ltd."],
  ["Mobile number", "081-234-5678"],
] as const

function Customer(props: React.ComponentProps<typeof DescriptionList>) {
  return (
    <DescriptionList {...props}>
      {customer.map(([term, details]) => (
        <DescriptionListItem key={term}>
          <DescriptionListTerm>{term}</DescriptionListTerm>
          <DescriptionListDetails>{details}</DescriptionListDetails>
        </DescriptionListItem>
      ))}
    </DescriptionList>
  )
}

const box = (element: Element) => element.getBoundingClientRect()

export const Horizontal: Story = {
  render: () => (
    <div className="w-[32rem]">
      <Customer />
    </div>
  ),
  play: async ({ canvas }) => {
    const terms = canvas.getAllByRole("term")
    const details = canvas.getAllByRole("definition")
    await expect(terms).toHaveLength(4)
    await expect(details).toHaveLength(4)
    const lefts = details.map((element) => box(element).left)
    await expect(new Set(lefts).size).toBe(1)
    await expect(lefts[0]).toBeGreaterThan(box(terms[3]!).right)
    await expect(box(details[0]!).top).toBe(box(terms[0]!).top)
    await expect(getComputedStyle(terms[0]!).fontSize).toBe("14px")
    await expect(getComputedStyle(terms[0]!).color).not.toBe(
      getComputedStyle(details[0]!).color
    )
    await expect(getComputedStyle(details[0]!).fontWeight).toBe("500")
    const rows = canvas.getAllByRole("term").map((term) => box(term).top)
    await expect(rows[1]! - box(terms[0]!).bottom).toBe(16)
  },
}

export const Vertical: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-col gap-8 bg-background p-2 text-foreground">
      <div className="w-[48rem]">
        <Customer orientation="vertical" columns={3} />
      </div>
      <div className="w-80">
        <Customer orientation="vertical" columns={3} />
      </div>
      <div className="w-[48rem]">
        <Customer orientation="vertical" />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const [wide, narrow, single] = [
      ...canvasElement.querySelectorAll("dl"),
    ].map((list) => [...list.querySelectorAll("dt")])
    const rows = (terms: HTMLElement[]) =>
      new Set(terms.map((term) => box(term).top)).size
    await expect(rows(wide!)).toBe(2)
    await expect(box(wide![1]!).left).toBeGreaterThan(box(wide![0]!).right)
    await expect(rows(narrow!)).toBe(4)
    await expect(rows(single!)).toBe(4)
    const details = wide![0]!.nextElementSibling!
    await expect(box(details).top).toBeGreaterThanOrEqual(box(wide![0]!).bottom)
    await expect(box(details).left).toBe(box(wide![0]!).left)
  },
}

export const Divided: Story = {
  render: () => (
    <div className="flex w-[32rem] flex-col gap-8">
      <Customer variant="divided" />
      <Customer variant="divided" size="sm" />
      <Customer variant="divided" orientation="vertical" columns={2} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [large, small, grid] = [...canvasElement.querySelectorAll("dl")]
    const first = large!.firstElementChild!
    await expect(getComputedStyle(first).borderTopWidth).toBe("1px")
    await expect(getComputedStyle(first).paddingTop).toBe("12px")
    await expect(getComputedStyle(large!).rowGap).toBe("0px")
    await expect(getComputedStyle(small!.firstElementChild!).paddingTop).toBe(
      "8px"
    )
    const items = [...grid!.children]
    for (const item of items) {
      await expect(getComputedStyle(item).borderTopWidth).toBe("1px")
      await expect(getComputedStyle(item).borderBottomWidth).toBe("0px")
    }
    await expect(box(items[1]!).top).toBe(box(items[0]!).top)
  },
}

export const Empty: Story = {
  render: () => (
    <div className="flex w-[32rem] flex-col gap-8">
      <DescriptionList>
        <DescriptionListItem>
          <DescriptionListTerm>Company</DescriptionListTerm>
          <DescriptionListDetails />
        </DescriptionListItem>
        <DescriptionListItem>
          <DescriptionListTerm>Notes</DescriptionListTerm>
          <DescriptionListDetails>{""}</DescriptionListDetails>
        </DescriptionListItem>
        <DescriptionListItem>
          <DescriptionListTerm>Count</DescriptionListTerm>
          <DescriptionListDetails>{0}</DescriptionListDetails>
        </DescriptionListItem>
      </DescriptionList>
      <DescriptionList>
        <DescriptionListItem>
          <DescriptionListTerm>บริษัท</DescriptionListTerm>
          <DescriptionListDetails emptyLabel="ไม่ระบุ">
            {null}
          </DescriptionListDetails>
        </DescriptionListItem>
      </DescriptionList>
    </div>
  ),
  play: async ({ canvas }) => {
    const [company, notes, count, thai] = canvas.getAllByRole("definition")
    await expect(company).toHaveAttribute("data-empty")
    await expect(company).toHaveTextContent("—Not provided")
    await expect(company!.querySelector(".sr-only")).toHaveTextContent(
      "Not provided"
    )
    await expect(
      getComputedStyle(company!.querySelector(".sr-only")!).position
    ).toBe("absolute")
    await expect(getComputedStyle(company!).color).toBe(
      getComputedStyle(canvas.getAllByRole("term")[0]!).color
    )
    await expect(notes).toHaveAttribute("data-empty")
    await expect(count).not.toHaveAttribute("data-empty")
    await expect(count).toHaveTextContent("0")
    await expect(thai).toHaveTextContent("ไม่ระบุ")
  },
}

const missing: string | null = null
const invoice: string | null = "INV-001"

export const ConditionalAndRender: Story = {
  render: () => (
    <DescriptionList
      size="sm"
      variant="divided"
      render={<dl aria-label="Order" className="w-80" />}
    >
      <DescriptionListItem>
        <DescriptionListTerm render={<dt className="uppercase" />}>
          Phone
        </DescriptionListTerm>
        <DescriptionListDetails>
          {missing}
          {missing !== null && <span>ext.</span>}
        </DescriptionListDetails>
      </DescriptionListItem>
      <DescriptionListItem>
        <DescriptionListTerm>Invoice</DescriptionListTerm>
        <DescriptionListDetails render={<dd className="font-mono" />}>
          {missing}
          {invoice}
        </DescriptionListDetails>
      </DescriptionListItem>
    </DescriptionList>
  ),
  play: async ({ canvas, canvasElement }) => {
    const list = canvasElement.querySelector("dl")!
    await expect(list).toHaveAttribute("aria-label", "Order")
    await expect(list).toHaveAttribute("data-slot", "description-list")
    await expect(list).toHaveAttribute("data-size", "sm")
    await expect(list).toHaveAttribute("data-variant", "divided")
    await expect(list).toHaveAttribute("data-orientation", "horizontal")
    await expect(box(list).width).toBe(320)
    const [phone, number] = canvas.getAllByRole("definition")
    // Children that all render nothing count as empty.
    await expect(phone).toHaveAttribute("data-empty")
    await expect(phone).toHaveTextContent("—Not provided")
    await expect(number).not.toHaveAttribute("data-empty")
    await expect(number).toHaveTextContent("INV-001")
    await expect(getComputedStyle(number!).fontFamily).toMatch(/mono/i)
    await expect(number).toHaveAttribute(
      "data-slot",
      "description-list-details"
    )
    const term = canvas.getByText("Phone")
    await expect(getComputedStyle(term).textTransform).toBe("uppercase")
    await expect(term).toHaveAttribute("data-slot", "description-list-term")
  },
}

export const LongContent: Story = {
  render: () => (
    <div className="w-[26rem] border border-dashed p-2">
      <DescriptionList>
        <DescriptionListItem>
          <DescriptionListTerm>
            ที่อยู่สำหรับออกใบกำกับภาษีของสำนักงานใหญ่
          </DescriptionListTerm>
          <DescriptionListDetails>
            บริษัทตัวอย่างจำกัดมหาชน 999/99 อาคารสูงมาก ชั้น 45 ถนนพระราม 4 แขวงคลองเตย
            เขตคลองเตย กรุงเทพมหานคร 10110
          </DescriptionListDetails>
        </DescriptionListItem>
        <DescriptionListItem>
          <DescriptionListTerm>Reference</DescriptionListTerm>
          <DescriptionListDetails>
            REF-00000000000000000000000000000000000000001
          </DescriptionListDetails>
        </DescriptionListItem>
      </DescriptionList>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const container = canvasElement.querySelector(".border-dashed")!
    await expect(container.scrollWidth).toBe(container.clientWidth)
    const [term] = canvas.getAllByRole("term")
    const list = term!.closest("dl")!
    await expect(box(term!).width).toBeLessThanOrEqual(
      box(list).width * 0.4 + 1
    )
    const reference = canvas.getAllByRole("definition")[1]!
    await expect(reference.scrollWidth).toBe(reference.clientWidth)
    await expect(box(reference).height).toBeGreaterThan(20)
  },
}

export const Narrow: Story = {
  render: () => (
    <div className="w-72">
      <Customer />
    </div>
  ),
  play: async ({ canvas }) => {
    const [term] = canvas.getAllByRole("term")
    const [details] = canvas.getAllByRole("definition")
    await expect(box(details!).top).toBeGreaterThanOrEqual(box(term!).bottom)
    await expect(box(details!).left).toBe(box(term!).left)
    await expect(box(details!).width).toBeGreaterThan(250)
  },
}

export const InCard: Story = {
  render: () => (
    <Card className="w-[30rem]">
      <CardHeader>
        <CardTitle>Purchase request PR-1042</CardTitle>
      </CardHeader>
      <CardContent>
        <DescriptionList>
          <DescriptionListItem>
            <DescriptionListTerm>Requested by</DescriptionListTerm>
            <DescriptionListDetails className="flex items-center gap-2">
              <Avatar size="sm" decorative>
                <AvatarFallback>PS</AvatarFallback>
              </Avatar>
              Preeya Srisuk
            </DescriptionListDetails>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListTerm>Status</DescriptionListTerm>
            <DescriptionListDetails>
              <Badge size="sm" variant="warning">
                Waiting for finance
              </Badge>
            </DescriptionListDetails>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListTerm>Supplier</DescriptionListTerm>
            <DescriptionListDetails>
              <a className="underline" href="#supplier">
                Office Supply Co.
              </a>
            </DescriptionListDetails>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListTerm>Total</DescriptionListTerm>
            <DescriptionListDetails
              render={<dd translate="no" />}
              className="tabular-nums"
            >
              ฿12,450.00
            </DescriptionListDetails>
          </DescriptionListItem>
        </DescriptionList>
      </CardContent>
    </Card>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Office Supply Co." })
    ).toBeVisible()
    const total = canvas.getByText("฿12,450.00")
    await expect(total).toHaveAttribute("translate", "no")
    await expect(total).toHaveAttribute("data-slot", "description-list-details")
    await expect(getComputedStyle(total).fontVariantNumeric).toBe(
      "tabular-nums"
    )
    const name = canvas.getByText("Preeya Srisuk")
    const term = canvas.getByText("Requested by")
    await expect(
      Math.abs(
        box(name).top +
          box(name).height / 2 -
          (box(term).top + box(term).height / 2)
      )
    ).toBeLessThan(6)
  },
}

export const Loading: Story = {
  render: () => (
    <div className="w-[32rem]">
      <DescriptionList aria-busy>
        {customer.map(([term]) => (
          <DescriptionListItem key={term}>
            <DescriptionListTerm>{term}</DescriptionListTerm>
            <DescriptionListDetails>
              <Skeleton className="h-4 w-40" />
            </DescriptionListDetails>
          </DescriptionListItem>
        ))}
      </DescriptionList>
    </div>
  ),
  play: async ({ canvas }) => {
    const [details] = canvas.getAllByRole("definition")
    await expect(details).not.toHaveAttribute("data-empty")
    await expect(details!.closest("dl")).toHaveAttribute("aria-busy", "true")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-col gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="w-[28rem] bg-background p-3 text-foreground"
        >
          <Customer variant="divided" />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const weights = canvas
      .getAllByText("Jane Cooper")
      .map((element) => getComputedStyle(element).fontWeight)
    await expect(weights[0]).toBe("700")
    for (const element of canvas.getAllByText("Jane Cooper")) {
      await expect(getComputedStyle(element).color).not.toBe(
        getComputedStyle(element.previousElementSibling!).color
      )
    }
  },
}
