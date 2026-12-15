import type * as React from "react"
import { expect, test } from "vitest"

import {
  DescriptionList,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
} from "@athene-x/ui/components/description-list"

import { box, render } from "../internal/test"

// The main behaviour of the description list: terms and their details side
// by side in two columns, stacked when the list is narrow, a grid of columns
// when vertical, and empty details marked as not provided. Edge cases the
// stories had were cut with the owner's scope (recipe section I).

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

test("terms and details sit side by side, the details in one column, and stack when narrow", async () => {
  const { container } = await render(
    <div className="flex flex-col gap-8">
      <div className="w-[32rem]">
        <Customer />
      </div>
      <div className="w-72">
        <Customer />
      </div>
    </div>
  )

  const [wide, narrow] = [...container.querySelectorAll("dl")]
  const terms = [...wide!.querySelectorAll("dt")]
  const details = [...wide!.querySelectorAll("dd")]
  expect(terms).toHaveLength(4)
  expect(details).toHaveLength(4)
  const lefts = details.map((element) => box(element).left)
  expect(new Set(lefts).size).toBe(1)
  expect(lefts[0]).toBeGreaterThan(box(terms[3]!).right)
  expect(box(details[0]!).top).toBe(box(terms[0]!).top)

  // Narrow: the details go under their term, from the same start.
  const narrowTerm = narrow!.querySelector("dt")!
  const narrowDetails = narrow!.querySelector("dd")!
  expect(box(narrowDetails).top).toBeGreaterThanOrEqual(box(narrowTerm).bottom)
  expect(box(narrowDetails).left).toBe(box(narrowTerm).left)
})

test("a vertical list puts each term above its details, in as many columns as fit", async () => {
  const { container } = await render(
    <div className="flex flex-col gap-8">
      <div className="w-[48rem]">
        <Customer orientation="vertical" columns={3} />
      </div>
      <div className="w-80">
        <Customer orientation="vertical" columns={3} />
      </div>
    </div>
  )

  const [wide, narrow] = [...container.querySelectorAll("dl")].map((list) => [
    ...list.querySelectorAll("dt"),
  ])
  const rows = (terms: HTMLElement[]) =>
    new Set(terms.map((term) => box(term).top)).size
  // Three columns: four items take two rows.
  expect(rows(wide!)).toBe(2)
  expect(box(wide![1]!).left).toBeGreaterThan(box(wide![0]!).right)
  // Too narrow for three: one item per row.
  expect(rows(narrow!)).toBe(4)
  const details = wide![0]!.nextElementSibling!
  expect(box(details).top).toBeGreaterThanOrEqual(box(wide![0]!).bottom)
  expect(box(details).left).toBe(box(wide![0]!).left)
})

test("empty details show a dash and read as not provided, while 0 is a value", async () => {
  const { canvas } = await render(
    <DescriptionList className="w-80">
      <DescriptionListItem>
        <DescriptionListTerm>Company</DescriptionListTerm>
        <DescriptionListDetails>{null}</DescriptionListDetails>
      </DescriptionListItem>
      <DescriptionListItem>
        <DescriptionListTerm>Count</DescriptionListTerm>
        <DescriptionListDetails>{0}</DescriptionListDetails>
      </DescriptionListItem>
      <DescriptionListItem>
        <DescriptionListTerm>บริษัท</DescriptionListTerm>
        <DescriptionListDetails emptyLabel="ไม่ระบุ" />
      </DescriptionListItem>
    </DescriptionList>
  )

  const [company, count, thai] = canvas.getAllByRole("definition")
  expect(company).toHaveAttribute("data-empty")
  expect(company).toHaveTextContent("—Not provided")
  expect(company!.firstElementChild).toHaveAttribute("aria-hidden", "true")
  expect(company!.querySelector(".sr-only")).toHaveTextContent("Not provided")
  expect(count).not.toHaveAttribute("data-empty")
  expect(count).toHaveTextContent("0")
  expect(thai).toHaveAttribute("data-empty")
  expect(thai).toHaveTextContent("—ไม่ระบุ")
})
