import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent, within } from "storybook/test"

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@athene-x/ui/components/pagination"

const meta = {
  title: "Components/Pagination",
  component: Pagination,
} satisfies Meta<typeof Pagination>

export default meta
type Story = StoryObj<typeof meta>

export const InPlace: Story = {
  render: function Example() {
    const [page, setPage] = useState(1)
    return (
      <Pagination navigationLabel="Customer pages">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            />
          </PaginationItem>
          {[1, 2, 3].map((number) => (
            <PaginationItem key={number}>
              <PaginationLink
                aria-label={`Page ${number}`}
                isActive={page === number}
                onClick={() => setPage(number)}
              >
                {number}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext
              disabled={page === 3}
              onClick={() => setPage(page + 1)}
            />
          </PaginationItem>
        </PaginationContent>
        <output>Page {page} of 3</output>
      </Pagination>
    )
  },
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Customer pages" })
    const page1 = within(nav).getByRole("button", { name: "Page 1" })
    const page2 = within(nav).getByRole("button", { name: "Page 2" })
    const page3 = within(nav).getByRole("button", { name: "Page 3" })
    const previous = within(nav).getByRole("button", { name: "Previous" })
    const next = within(nav).getByRole("button", { name: "Next" })
    await expect(previous).toBeDisabled()
    await expect(page1).toHaveAttribute("aria-current", "page")
    await expect(getComputedStyle(page1).height).toBe("36px")
    await userEvent.tab()
    await expect(page1).toHaveFocus()
    await userEvent.tab()
    await expect(page2).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(page2).toHaveAttribute("aria-current", "page")
    await expect(page1).not.toHaveAttribute("aria-current")
    await userEvent.click(next)
    await expect(page3).toHaveAttribute("aria-current", "page")
    await expect(next).toBeDisabled()
    await expect(within(nav).getByRole("status")).toHaveTextContent(
      "Page 3 of 3"
    )
  },
}

export const LinksAndOmittedPages: Story = {
  render: () => (
    <Pagination navigationLabel="فرز الصفحات" dir="rtl" className="w-36">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious href="#first" previousLabel="السابقة" showLabel />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#second" isActive>
            2
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationEllipsis moreLabel="المزيد من الصفحات" />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext href="#third" nextLabel="التالية" showLabel={false} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  ),
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "فرز الصفحات" })
    const previous = within(nav).getByRole("link", { name: "السابقة" })
    await userEvent.tab()
    await expect(previous).toHaveFocus()
    await expect(previous).toHaveAttribute("href", "#first")
    await expect(getComputedStyle(previous.querySelector("svg")!).rotate).toBe(
      "180deg"
    )
    await userEvent.tab()
    const current = within(nav).getByRole("link", { name: "2" })
    await expect(current).toHaveFocus()
    await expect(current).toHaveAttribute("aria-current", "page")
    await expect(within(nav).getByText("المزيد من الصفحات")).toBeInTheDocument()
    await userEvent.tab()
    const next = within(nav).getByRole("link", { name: "التالية" })
    await expect(next).toHaveFocus()
    await expect(next).toHaveAttribute("href", "#third")
    await expect(nav.scrollWidth).toBe(nav.clientWidth)
  },
}

const older = fn()

export const LabelsAndLinkProps: Story = {
  beforeEach: () => older.mockClear(),
  render: () => (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious href="#newer" text="Newer" showLabel={false} />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#page-2" target="_blank" rel="noreferrer">
            2
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationEllipsis />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            text="Older"
            nextLabel="Older posts"
            onClick={older}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  ),
  play: async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Pagination" })
    await expect(nav).toHaveAttribute("data-slot", "pagination")

    // The deprecated text prop still names the control.
    const previous = within(nav).getByRole("link", { name: "Newer" })
    await expect(previous).toHaveAttribute("data-slot", "pagination-previous")
    await expect(previous).toHaveTextContent("")
    await expect(previous.getBoundingClientRect().width).toBe(36)

    const page = within(nav).getByRole("link", { name: "2" })
    await expect(page).toHaveAttribute("data-slot", "pagination-link")
    await expect(page).toHaveAttribute("target", "_blank")
    await expect(page).toHaveAttribute("rel", "noreferrer")
    await expect(page).not.toHaveAttribute("aria-current")
    await expect(page).not.toHaveAttribute("data-active")

    const more = within(nav).getByText("More pages")
    await expect(more).toHaveClass("sr-only")
    await expect(more.parentElement).toHaveAttribute(
      "data-slot",
      "pagination-ellipsis"
    )

    // nextLabel wins over text.
    const next = within(nav).getByRole("button", { name: "Older posts" })
    await expect(next).toHaveTextContent("Older posts")
    await expect(next).toHaveAttribute("data-slot", "pagination-next")
    await expect(within(nav).queryByText("Older")).toBeNull()
    next.focus()
    await userEvent.keyboard(" ")
    await expect(older).toHaveBeenCalledOnce()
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

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationLink
            render={<a href="#one">1</a>}
            isActive
            size="icon-sm"
          />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            disabled
            href="#two"
            showLabel={false}
            size="icon-sm"
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  ),
  play: async ({ canvas }) => {
    const current = canvas.getByRole("link", { name: "1" })
    await userEvent.tab()
    await expect(current).toHaveFocus()
    const next = canvas.getByRole("button", { name: "Next" })
    await expect(next).toBeDisabled()
    await expect(getComputedStyle(current).height).toBe("32px")
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(current).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--control-border-width").trim()
    )
    await expect(
      parseInt(getComputedStyle(current).fontWeight)
    ).toBeGreaterThanOrEqual(
      parseInt(getComputedStyle(html).getPropertyValue("--control-font-weight"))
    )
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
