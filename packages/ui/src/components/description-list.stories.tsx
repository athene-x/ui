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
import { Item, ItemTitle } from "@athene-x/ui/components/item"
import { Skeleton } from "@athene-x/ui/components/skeleton"

import { inDark, REFERENCE_STYLE, referencePlay } from "../internal/story"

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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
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
  }),
}

export const Divided: Story = {
  render: () => (
    <div className="flex w-[32rem] flex-col gap-8">
      <Customer appearance="divided" />
      <Customer appearance="divided" spacing="sm" />
      <Customer appearance="divided" orientation="vertical" columns={2} />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
}

const missing: string | null = null
const invoice: string | null = "INV-001"

export const ConditionalAndRender: Story = {
  render: () => (
    <div>
      <DescriptionList
        spacing="sm"
        appearance="divided"
        render={<dl aria-label="Order" className="w-80" />}
      >
        <DescriptionListItem render={<div lang="en" />}>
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
      <DescriptionList render={<dl aria-label="Defaults" />}>
        <DescriptionListItem>
          <DescriptionListTerm>Currency</DescriptionListTerm>
          <DescriptionListDetails>THB</DescriptionListDetails>
        </DescriptionListItem>
      </DescriptionList>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const list = canvasElement.querySelector("dl")!
    await expect(list).toHaveAttribute("aria-label", "Order")
    await expect(list).toHaveAttribute("data-slot", "description-list")
    // The whole set of data attributes, so none for size, variant or
    // orientation; the second list, with no props, has neither of ours.
    const dataNames = (element: Element) =>
      element
        .getAttributeNames()
        .filter((name) => name.startsWith("data-"))
        // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
        .sort()
    await expect(dataNames(list)).toEqual([
      "data-appearance",
      "data-slot",
      "data-spacing",
    ])
    await expect(list).toHaveAttribute("data-spacing", "sm")
    await expect(list).toHaveAttribute("data-appearance", "divided")
    const defaults = canvasElement.querySelectorAll("dl")[1]!
    await expect(dataNames(defaults)).toEqual(["data-slot"])
    const item = list.firstElementChild!
    await expect(item).toHaveAttribute("lang", "en")
    await expect(dataNames(item)).toEqual(["data-slot"])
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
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
  }),
}

export const Narrow: Story = {
  render: () => (
    <div className="w-72">
      <Customer />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [term] = canvas.getAllByRole("term")
    const [details] = canvas.getAllByRole("definition")
    await expect(box(details!).top).toBeGreaterThanOrEqual(box(term!).bottom)
    await expect(box(details!).left).toBe(box(term!).left)
    await expect(box(details!).width).toBeGreaterThan(250)
  }),
}

// Runs in every style: the padding and gap of a card differ between them.
// Dark, as the Avatar stories are: upstream's fallback text is under 4.5:1 in
// the light theme.
export const InCard: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-col gap-4">
      <Card size="sm" className="w-[30rem]">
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
      <Card size="sm" className="w-[30rem]">
        <CardHeader>
          <CardTitle>Purchase request PR-1043</CardTitle>
        </CardHeader>
        <CardContent>No list here.</CardContent>
      </Card>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    // The card around a list is spaced like one without.
    const [withList, without] = [
      ...canvasElement.querySelectorAll('[data-slot="card"]'),
    ].map((card) => {
      const outer = getComputedStyle(card)
      const content = getComputedStyle(
        card.querySelector('[data-slot="card-content"]')!
      )
      return [
        outer.paddingTop,
        outer.paddingBottom,
        outer.rowGap,
        content.paddingLeft,
        content.paddingRight,
      ]
    })
    await expect(withList).toEqual(without)

    // The rest is nova's.
    if (__ATHENE_STYLE__ !== REFERENCE_STYLE) return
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
        <DescriptionListItem>
          <DescriptionListTerm>Notes</DescriptionListTerm>
          <DescriptionListDetails />
        </DescriptionListItem>
      </DescriptionList>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const definitions = canvas.getAllByRole("definition")
    const details = definitions[0]!
    // A skeleton is content; the row without any shows what empty looks like.
    await expect(details).not.toHaveAttribute("data-empty")
    await expect(definitions.at(-1)).toHaveAttribute("data-empty")
    await expect(details.closest("dl")).toHaveAttribute("aria-busy", "true")
  }),
}

export const FalsyDetails: Story = {
  render: () => (
    <DescriptionList className="w-80">
      {Object.entries({
        zero: 0,
        "empty string": "",
        null: null,
        false: false,
        true: true,
        "empty array": [],
        "array of nothing": [null, false, true],
      }).map(([term, value]) => (
        <DescriptionListItem key={term}>
          <DescriptionListTerm>{term}</DescriptionListTerm>
          <DescriptionListDetails>{value}</DescriptionListDetails>
        </DescriptionListItem>
      ))}
    </DescriptionList>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [zero, ...empty] = canvas.getAllByRole("definition")
    await expect(zero!.textContent).toBe("0")
    await expect(zero).not.toHaveAttribute("data-empty")
    await expect(empty).toHaveLength(6)
    for (const details of empty) {
      await expect(details).toHaveAttribute("data-empty")
      await expect(details.textContent).toBe("—Not provided")
      await expect(details.firstElementChild).toHaveAttribute(
        "aria-hidden",
        "true"
      )
      await expect(getComputedStyle(details).color).not.toBe(
        getComputedStyle(zero!).color
      )
    }
  }),
}

export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl" className="w-[32rem]">
      <DescriptionList>
        <DescriptionListItem>
          <DescriptionListTerm>الاسم</DescriptionListTerm>
          <DescriptionListDetails>جين</DescriptionListDetails>
        </DescriptionListItem>
      </DescriptionList>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const term = canvas.getByRole("term")
    const details = canvas.getByRole("definition")
    await expect(box(details).right).toBeLessThan(box(term).left)
    await expect(box(details).top).toBe(box(term).top)
  }),
}

// A nested list takes nothing from the one around it.
export const Nested: Story = {
  render: () => (
    <DescriptionList
      appearance="divided"
      spacing="sm"
      orientation="vertical"
      className="w-[32rem]"
    >
      <DescriptionListItem>
        <DescriptionListTerm>Address</DescriptionListTerm>
        <DescriptionListDetails>
          <DescriptionList aria-label="plain">
            <DescriptionListItem>
              <DescriptionListTerm>City</DescriptionListTerm>
              <DescriptionListDetails>Bangkok</DescriptionListDetails>
            </DescriptionListItem>
          </DescriptionList>
          <DescriptionList aria-label="divided" appearance="divided">
            <DescriptionListItem>
              <DescriptionListTerm>Zip</DescriptionListTerm>
              <DescriptionListDetails>10110</DescriptionListDetails>
            </DescriptionListItem>
          </DescriptionList>
        </DescriptionListDetails>
      </DescriptionListItem>
    </DescriptionList>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const item = (term: string) =>
      getComputedStyle(canvas.getByText(term).parentElement!)
    await expect(item("Address").paddingTop).toBe("8px")
    await expect(item("Address").display).toBe("flex")
    await expect(item("City").display).toBe("grid")
    await expect(item("City").borderTopWidth).toBe("0px")
    await expect(item("City").paddingTop).toBe("0px")
    await expect(item("Zip").paddingTop).toBe("12px")
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="flex w-[40rem] flex-col gap-8">
      {(["plain", "divided"] as const).flatMap((appearance) =>
        (["default", "sm"] as const).flatMap((spacing) => [
          <Customer
            key={`${appearance}-${spacing}`}
            appearance={appearance}
            spacing={spacing}
          />,
          ...([1, 2, 3] as const).map((columns) => (
            <Customer
              key={`${appearance}-${spacing}-${columns}`}
              appearance={appearance}
              spacing={spacing}
              orientation="vertical"
              columns={columns}
            />
          )),
        ])
      )}
      <DescriptionList>
        <DescriptionListItem>
          <DescriptionListTerm>Notes</DescriptionListTerm>
          <DescriptionListDetails />
        </DescriptionListItem>
      </DescriptionList>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// Runs in every style: the list's text is Item's and its values are as heavy
// as ItemTitle.
export const DescriptionListFollowsStyle: Story = {
  render: () => (
    <div className="grid w-80 gap-4">
      <DescriptionList>
        <DescriptionListItem>
          <DescriptionListTerm>Plan</DescriptionListTerm>
          <DescriptionListDetails>Team</DescriptionListDetails>
        </DescriptionListItem>
      </DescriptionList>
      <Item>
        <ItemTitle>Item title</ItemTitle>
      </Item>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const list = getComputedStyle(canvasElement.querySelector("dl")!)
    const title = canvas.getByText("Item title")
    const item = getComputedStyle(title.closest('[data-slot="item"]')!)
    await expect(list.fontSize).toBe(item.fontSize)
    await expect(list.lineHeight).toBe(item.lineHeight)
    await expect(getComputedStyle(canvas.getByText("Team")).fontWeight).toBe(
      getComputedStyle(title).fontWeight
    )
  },
}

// Runs in every style: a caller's class wins over our rules and over the
// classes the root puts on its items. Each list has a second item without
// classes, to show that there is something to win over. In the narrow lists
// the caller's class takes the same variant as ours.
export const DescriptionListClassNameWins: Story = {
  render: () => {
    const items = (name: string, className: string) =>
      [className, ""].map((value, index) => (
        <DescriptionListItem
          key={index}
          data-testid={`${name}-${index ? "default" : "own"}`}
          className={value}
        >
          <DescriptionListTerm>Term</DescriptionListTerm>
          <DescriptionListDetails>Value</DescriptionListDetails>
        </DescriptionListItem>
      ))
    return (
      <div className="grid w-[32rem] gap-4">
        <DescriptionList>
          {items("horizontal", "col-span-1 flex items-center")}
        </DescriptionList>
        <DescriptionList orientation="vertical">
          {items("vertical", "grid")}
        </DescriptionList>
        <DescriptionList appearance="divided">
          {items("divided", "border-t-0 py-0")}
        </DescriptionList>
        <DescriptionList
          appearance="divided"
          spacing="sm"
          orientation="vertical"
        >
          {items("divided-vertical", "block border-t-0 py-0")}
        </DescriptionList>
        {["", "@max-sm/description-list:grid"].map((className) => (
          <div key={className} className="w-72">
            <DescriptionList>
              {items(className ? "moved" : "unmoved", className)}
            </DescriptionList>
          </div>
        ))}
        <DescriptionList
          data-testid="list"
          className="grid-cols-1 gap-y-1 text-lg"
        >
          <DescriptionListItem>
            <DescriptionListTerm className="text-primary">
              Own term
            </DescriptionListTerm>
            <DescriptionListDetails className="font-light text-primary">
              Own value
            </DescriptionListDetails>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListTerm>Missing</DescriptionListTerm>
            <DescriptionListDetails
              data-testid="missing"
              className="text-primary"
            />
          </DescriptionListItem>
        </DescriptionList>
        <span className="text-primary">reference</span>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const style = (id: string) => getComputedStyle(canvas.getByTestId(id))

    await expect(style("horizontal-default").display).toBe("grid")
    await expect(style("horizontal-default").gridColumnEnd).toBe("-1")
    await expect(style("horizontal-default").alignItems).toBe("baseline")
    await expect(style("horizontal-own").display).toBe("flex")
    await expect(style("horizontal-own").gridColumnEnd).toBe("span 1")
    await expect(style("horizontal-own").alignItems).toBe("center")

    await expect(style("vertical-default").display).toBe("flex")
    await expect(style("vertical-own").display).toBe("grid")

    await expect(style("divided-default").borderTopWidth).toBe("1px")
    await expect(style("divided-default").paddingTop).toBe("12px")
    await expect(style("divided-own").borderTopWidth).toBe("0px")
    await expect(style("divided-own").paddingTop).toBe("0px")

    await expect(style("divided-vertical-default").display).toBe("flex")
    await expect(style("divided-vertical-default").borderTopWidth).toBe("1px")
    await expect(style("divided-vertical-default").paddingTop).toBe("8px")
    await expect(style("divided-vertical-own").display).toBe("block")
    await expect(style("divided-vertical-own").borderTopWidth).toBe("0px")
    await expect(style("divided-vertical-own").paddingTop).toBe("0px")

    await expect(style("unmoved-own").display).toBe("flex")
    await expect(style("moved-default").display).toBe("flex")
    await expect(style("moved-own").display).toBe("grid")

    const list = style("list")
    await expect(list.gridTemplateColumns.split(" ")).toHaveLength(1)
    await expect(list.rowGap).toBe("4px")
    await expect(list.fontSize).toBe("18px")
    const color = getComputedStyle(canvas.getByText("reference")).color
    await expect(getComputedStyle(canvas.getByText("Own term")).color).toBe(
      color
    )
    const value = getComputedStyle(canvas.getByText("Own value"))
    await expect(value.color).toBe(color)
    await expect(value.fontWeight).toBe("300")
    await expect(style("missing").color).toBe(color)
  },
}
