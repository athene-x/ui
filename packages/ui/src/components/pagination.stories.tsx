import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { useState } from "react"
import { expect, fn, userEvent, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Field, FieldLabel } from "@athene-x/ui/components/field"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@athene-x/ui/components/pagination"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@athene-x/ui/components/select"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  resetWarnings,
  snapshot,
  spyOnConsole,
} from "../internal/story"

const meta = {
  title: "Components/Pagination",
  component: Pagination,
} satisfies Meta<typeof Pagination>

export default meta
type Story = StoryObj<typeof meta>

const pressed = fn()

export const InPlace: Story = {
  beforeEach: () => pressed.mockClear(),
  render: function Example() {
    const [page, setPage] = useState(1)
    const go = (next: number) => () => {
      pressed(next)
      setPage(next)
    }
    return (
      <Pagination navigationLabel="Customer pages">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious disabled={page === 1} onClick={go(page - 1)} />
          </PaginationItem>
          {[1, 2, 3].map((number) => (
            <PaginationItem key={number}>
              <PaginationLink
                aria-label={`Page ${number}`}
                isActive={page === number}
                onClick={go(number)}
              >
                {number}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext disabled={page === 3} onClick={go(page + 1)} />
          </PaginationItem>
        </PaginationContent>
        <output>Page {page} of 3</output>
      </Pagination>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "Customer pages" })
    const button = (name: string) => within(nav).getByRole("button", { name })
    const page1 = button("Page 1")
    const page2 = button("Page 2")
    const page3 = button("Page 3")
    const previous = button("Go to previous page")
    const next = button("Go to next page")
    await expect(previous.tagName).toBe("A")
    await expect(previous).toHaveAttribute("aria-disabled", "true")
    await expect(next).not.toHaveAttribute("aria-disabled")
    await expect(page1).toHaveAttribute("aria-current", "page")
    await userEvent.tab()
    await expect(page1).toHaveFocus()
    await userEvent.tab()
    await expect(page2).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(page2).toHaveAttribute("aria-current", "page")
    await expect(page1).not.toHaveAttribute("aria-current")
    await userEvent.click(next)
    await expect(page3).toHaveAttribute("aria-current", "page")
    await expect(next).toHaveAttribute("aria-disabled", "true")
    await expect(within(nav).getByRole("status")).toHaveTextContent(
      "Page 3 of 3"
    )
    await expect(pressed.mock.calls).toEqual([[2], [3]])
  }),
}

export const LinksAndOmittedPages: Story = {
  render: () => (
    <Pagination navigationLabel="فرز الصفحات" dir="rtl" className="w-60">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href="#first"
            previousLabel="السابقة"
            text="السابقة"
          />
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "فرز الصفحات" })
    const previous = within(nav).getByRole("link", { name: "السابقة" })
    await userEvent.tab()
    await expect(previous).toHaveFocus()
    await expect(previous).toHaveAttribute("href", "#first")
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
  }),
}

const older = fn()

export const LabelsAndLinkProps: Story = {
  beforeEach: () => older.mockClear(),
  render: () => (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href="#newer"
            text="Newer"
            previousLabel="Newer posts"
            showLabel={false}
          />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#page-2" target="_blank" rel="noreferrer">
            2
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#page-3" isActive>
            3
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
        <PaginationItem>
          <PaginationNext
            href="#last"
            text="Last"
            nextLabel="From label"
            aria-label="Last page"
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const nav = canvas.getByRole("navigation", { name: "pagination" })
    await expect(nav).toHaveAttribute("data-slot", "pagination")

    const previous = within(nav).getByRole("link", { name: "Newer posts" })
    await expect(previous).toHaveTextContent("")
    await expect(previous).toHaveAttribute("data-slot", "pagination-link")

    const page = within(nav).getByRole("link", { name: "2" })
    await expect(page).toHaveAttribute("target", "_blank")
    await expect(page).toHaveAttribute("rel", "noreferrer")
    await expect(page).not.toHaveAttribute("aria-current")
    await expect(page).not.toHaveAttribute("data-active")
    const active = within(nav).getByRole("link", { name: "3" })
    await expect(active).toHaveAttribute("aria-current", "page")
    await expect(active).toHaveAttribute("data-active", "true")

    // Upstream hides the whole ellipsis, label included.
    const more = within(nav).getByText("More pages")
    await expect(more).toHaveClass("sr-only")
    await expect(more.parentElement).toHaveAttribute("aria-hidden", "true")

    const next = within(nav).getByRole("button", { name: "Older posts" })
    await expect(next).toHaveTextContent("Older")
    next.focus()
    await userEvent.keyboard(" ")
    await expect(older).toHaveBeenCalledOnce()

    // An `aria-label` of the caller's wins over the label prop.
    within(nav).getByRole("link", { name: "Last page" })
  }),
}

const onDisabled = fn()
const onEnabled = fn()
const onLoading = fn()

export const Disabled: Story = {
  beforeEach: () => {
    onDisabled.mockClear()
    onEnabled.mockClear()
    onLoading.mockClear()
    // `warnOnce` logs a message once per page: forget them, so that a
    // warning of this story's cannot be swallowed.
    resetWarnings()
    return spyOnConsole()
  },
  render: () => (
    <Pagination>
      <PaginationContent>
        {[true, false].map((disabled) => (
          <PaginationItem key={String(disabled)}>
            <PaginationLink
              href="#page"
              disabled={disabled}
              aria-label={disabled ? "Off 1" : "On 1"}
              onClick={(event) => {
                event.preventDefault()
                ;(disabled ? onDisabled : onEnabled)()
              }}
            >
              1
            </PaginationLink>
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext href="#next" disabled />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink disabled focusableWhenDisabled aria-label="Focus 3">
            3
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink
            loading={true}
            onClick={onLoading}
            aria-label="Load 4"
          >
            4
          </PaginationLink>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const off = canvas.getByRole("button", { name: "Off 1" })
    const on = canvas.getByRole("link", { name: "On 1" })
    await expect(off.tagName).toBe("A")
    await expect(off).toHaveAttribute("aria-disabled", "true")
    await expect(off).not.toHaveAttribute("href")
    await expect(off).toHaveAttribute("data-slot", "pagination-link")
    await expect(on).toHaveAttribute("href", "#page")
    await expect(on).not.toHaveAttribute("aria-disabled")
    await expect(getComputedStyle(off).opacity).toBe("0.5")
    await expect(getComputedStyle(off).pointerEvents).toBe("none")
    await expect(getComputedStyle(on).opacity).toBe("1")
    off.click()
    off.focus()
    await userEvent.keyboard("{Enter}")
    await expect(onDisabled).not.toHaveBeenCalled()
    on.click()
    on.focus()
    await userEvent.keyboard("{Enter}")
    await expect(onEnabled).toHaveBeenCalledTimes(2)

    const next = canvas.getByRole("button", { name: "Go to next page" })
    await expect(next).toHaveAttribute("aria-disabled", "true")
    await expect(next).not.toHaveAttribute("href")

    const focusable = canvas.getByRole("button", { name: "Focus 3" })
    await expect(focusable).toHaveAttribute("tabindex", "0")
    await expect(off).toHaveAttribute("tabindex", "-1")

    const loading = canvas.getByRole("button", { name: "Load 4" })
    loading.click()
    await expect(onLoading).not.toHaveBeenCalled()
    await expect(loading).toHaveAttribute("aria-busy", "true")

    // Button warns when a link is given `disabled`; none of these do.
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  }),
}

// Stands for a router's link that cannot render without an `href`.
function RouterLink({ href, children, ...props }: React.ComponentProps<"a">) {
  if (href === undefined) throw new Error("RouterLink: href is required")
  return (
    <a data-router="" href={href} {...props}>
      {children}
    </a>
  )
}

const onRouted = fn()
const onElement = fn()

export const Render: Story = {
  beforeEach: () => {
    onRouted.mockClear()
    onElement.mockClear()
    resetWarnings()
    return spyOnConsole()
  },
  render: () => (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious href="#previous" render={<RouterLink />} />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink
            href="#two"
            isActive
            aria-label="Page 2"
            render={<RouterLink className="italic" onClick={onElement} />}
            onClick={(event) => {
              event.preventDefault()
              onRouted()
            }}
          >
            2
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink
            href="#from-part"
            render={<RouterLink href="#from-element" />}
          >
            3
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink
            disabled
            aria-label="Page 4"
            style={{ textIndent: "1px", letterSpacing: "1px" }}
            render={
              <RouterLink
                href="#four"
                className="italic"
                style={{ letterSpacing: "2px", wordSpacing: "2px" }}
                data-testid="off"
                onClick={onElement}
              />
            }
            onClick={onRouted}
          >
            4
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            href="#next"
            nextLabel="Next page"
            showLabel={false}
            render={<RouterLink />}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const link = (name: string) => canvas.getByRole("link", { name })
    const previous = link("Go to previous page")
    await expect(previous).toHaveAttribute("data-router")
    await expect(previous).toHaveAttribute("href", "#previous")
    await expect(previous).toHaveAttribute("data-slot", "pagination-link")
    await expect(previous).toHaveTextContent("Previous")

    const current = link("Page 2")
    await expect(current).toHaveAttribute("data-router")
    await expect(current).toHaveAttribute("href", "#two")
    await expect(current).toHaveAttribute("aria-current", "page")
    await expect(current).toHaveAttribute("data-active", "true")
    await expect(current).toHaveClass("italic", "group/button")
    await userEvent.click(current)
    await expect(onRouted).toHaveBeenCalledOnce()
    // The element's own `onClick` runs too, while the link is enabled.
    await expect(onElement).toHaveBeenCalledOnce()

    // The element's own props win.
    await expect(link("3")).toHaveAttribute("href", "#from-element")

    const next = link("Next page")
    await expect(next).toHaveAttribute("data-router")
    await expect(next).toHaveAttribute("href", "#next")

    // Disabled, the element is not mounted: a router's link needs an `href`.
    const off = canvas.getByRole("button", { name: "Page 4" })
    await expect(off.tagName).toBe("A")
    await expect(off).not.toHaveAttribute("data-router")
    await expect(off).not.toHaveAttribute("href")
    await expect(off).toHaveAttribute("aria-disabled", "true")
    await expect(off).toHaveAttribute("data-testid", "off")
    await expect(off).toHaveClass("italic", "group/button")
    // Both styles, and the element's own wins, as on an enabled link.
    await expect(off.style.textIndent).toBe("1px")
    await expect(off.style.wordSpacing).toBe("2px")
    await expect(off.style.letterSpacing).toBe("2px")
    onRouted.mockClear()
    onElement.mockClear()
    off.click()
    off.focus()
    await userEvent.keyboard("{Enter}")
    await expect(onRouted).not.toHaveBeenCalled()
    await expect(onElement).not.toHaveBeenCalled()

    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  }),
}

// `variant` wins over the one `isActive` picks.
export const Variants: Story = {
  render: () => (
    <div className="flex gap-2">
      <Pagination aria-label="Variants">
        <PaginationContent>
          <PaginationItem>
            <PaginationLink href="#a" isActive variant="secondary">
              1
            </PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#b" isActive>
              2
            </PaginationLink>
          </PaginationItem>
        </PaginationContent>
      </Pagination>
      <Button variant="secondary">swatch</Button>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const background = (element: Element) =>
      getComputedStyle(element).backgroundColor
    const secondary = canvas.getByRole("link", { name: "1" })
    const outline = canvas.getByRole("link", { name: "2" })
    await expect(background(secondary)).toBe(
      background(canvas.getByRole("button", { name: "swatch" }))
    )
    await expect(background(outline)).not.toBe(background(secondary))
    await expect(secondary).toHaveAttribute("aria-current", "page")
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="grid gap-3">
      <Pagination navigationLabel="Numbers">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href="#" />
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#">1</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#" isActive>
              2
            </PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationEllipsis />
          </PaginationItem>
          <PaginationItem>
            <PaginationNext href="#" />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
      <Pagination navigationLabel="Icons and disabled">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href="#" showLabel={false} />
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#" disabled>
              1
            </PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationNext href="#" showLabel={false} />
          </PaginationItem>
          <PaginationItem>
            <PaginationNext href="#" disabled />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

type UpstreamPaginationLinkProps = {
  isActive?: boolean
} & Pick<React.ComponentProps<typeof Button>, "size"> &
  React.ComponentProps<"a">

// upstream-replica: pagination Pagination PaginationContent PaginationItem PaginationLink PaginationPrevious PaginationNext PaginationEllipsis
function UpstreamPagination({
  className,
  ...props
}: React.ComponentProps<"nav">) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      data-slot="pagination"
      className={cn(
        "cn-pagination mx-auto flex w-full justify-center",
        className
      )}
      {...props}
    />
  )
}

function UpstreamPaginationContent({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("cn-pagination-content flex items-center", className)}
      {...props}
    />
  )
}

function UpstreamPaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />
}

function UpstreamPaginationLink({
  className,
  isActive,
  size = "icon",
  ...props
}: UpstreamPaginationLinkProps) {
  return (
    <Button
      variant={isActive ? "outline" : "ghost"}
      size={size}
      className={cn("cn-pagination-link", className)}
      nativeButton={false}
      render={
        <a
          aria-current={isActive ? "page" : undefined}
          data-slot="pagination-link"
          data-active={isActive}
          {...props}
        />
      }
    />
  )
}

function UpstreamPaginationPrevious({
  className,
  text = "Previous",
  ...props
}: React.ComponentProps<typeof UpstreamPaginationLink> & { text?: string }) {
  return (
    <UpstreamPaginationLink
      aria-label="Go to previous page"
      size="default"
      className={cn("cn-pagination-previous", className)}
      {...props}
    >
      <IconPlaceholder
        lucide="ChevronLeftIcon"
        tabler="IconChevronLeft"
        hugeicons="ArrowLeft01Icon"
        phosphor="CaretLeftIcon"
        remixicon="RiArrowLeftSLine"
        data-icon="inline-start"
        className="cn-rtl-flip"
      />
      <span className="cn-pagination-previous-text hidden sm:block">
        {text}
      </span>
    </UpstreamPaginationLink>
  )
}

function UpstreamPaginationNext({
  className,
  text = "Next",
  ...props
}: React.ComponentProps<typeof UpstreamPaginationLink> & { text?: string }) {
  return (
    <UpstreamPaginationLink
      aria-label="Go to next page"
      size="default"
      className={cn("cn-pagination-next", className)}
      {...props}
    >
      <span className="cn-pagination-next-text hidden sm:block">{text}</span>
      <IconPlaceholder
        lucide="ChevronRightIcon"
        tabler="IconChevronRight"
        hugeicons="ArrowRight01Icon"
        phosphor="CaretRightIcon"
        remixicon="RiArrowRightSLine"
        data-icon="inline-end"
        className="cn-rtl-flip"
      />
    </UpstreamPaginationLink>
  )
}

function UpstreamPaginationEllipsis({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn(
        "cn-pagination-ellipsis flex items-center justify-center",
        className
      )}
      {...props}
    >
      <IconPlaceholder
        lucide="MoreHorizontalIcon"
        tabler="IconDots"
        hugeicons="MoreHorizontalCircle01Icon"
        phosphor="DotsThreeIcon"
        remixicon="RiMoreLine"
      />
      <span className="sr-only">More pages</span>
    </span>
  )
}
// end upstream-replica

const OURS = {
  Root: Pagination,
  Content: PaginationContent,
  Item: PaginationItem,
  Link: PaginationLink,
  Previous: PaginationPrevious,
  Next: PaginationNext,
  Ellipsis: PaginationEllipsis,
}

const THEIRS = {
  Root: UpstreamPagination,
  Content: UpstreamPaginationContent,
  Item: UpstreamPaginationItem,
  Link: UpstreamPaginationLink,
  Previous: UpstreamPaginationPrevious,
  Next: UpstreamPaginationNext,
  Ellipsis: UpstreamPaginationEllipsis,
}

function Placements({ id, parts: P }: { id: string; parts: typeof THEIRS }) {
  return (
    <>
      <P.Root aria-label={`Basic ${id}`}>
        <P.Content>
          <P.Item>
            <P.Previous href="#" />
          </P.Item>
          <P.Item>
            <P.Link href="#">1</P.Link>
          </P.Item>
          <P.Item>
            <P.Link href="#" isActive>
              2
            </P.Link>
          </P.Item>
          <P.Item>
            <P.Link isActive={false}>3</P.Link>
          </P.Item>
          <P.Item>
            <P.Ellipsis />
          </P.Item>
          <P.Item>
            <P.Next href="#" />
          </P.Item>
        </P.Content>
      </P.Root>
      <div className="flex items-center justify-between gap-4">
        <Field orientation="horizontal" className="w-fit">
          <FieldLabel htmlFor={`rows-${id}`}>Rows per page</FieldLabel>
          <Select defaultValue="25">
            <SelectTrigger className="w-20" id={`rows-${id}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start">
              <SelectGroup>
                <SelectItem value="25">25</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <P.Root className="mx-0 w-auto" aria-label={`Rows ${id}`}>
          <P.Content>
            <P.Item>
              <P.Previous href="#" />
            </P.Item>
            <P.Item>
              <P.Next />
            </P.Item>
          </P.Content>
        </P.Root>
      </div>
    </>
  )
}

/** With upstream's props only, the DOM and look are upstream's. */
export const PaginationMatchesUpstream: Story = {
  render: () => (
    // The transform makes each copy the containing block of Select's fixed,
    // hidden input, so their boxes compare too.
    <div className="grid gap-4">
      <div data-testid="ours" className="grid w-160 transform-gpu gap-3">
        <Placements id="ours" parts={OURS} />
      </div>
      <div data-testid="theirs" className="grid w-160 transform-gpu gap-3">
        <Placements id="theirs" parts={THEIRS} />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    const names = (root: HTMLElement) =>
      [...root.querySelectorAll("[data-slot^=pagination]")].map(
        (part) => new Set(part.getAttributeNames())
      )
    await expect(names(ours)).toEqual(names(theirs))
    // The default names and texts are upstream's.
    const said = (root: HTMLElement) =>
      [...root.querySelectorAll("[data-slot^=pagination-]")].map((part) => [
        part.getAttribute("aria-label"),
        part.textContent,
      ])
    await expect(said(ours)).toEqual(said(theirs))
  },
}

/**
 * In every style the icon of `showLabel={false}` sits in the middle of a
 * square button, with none of upstream's important padding on one side, and
 * a caller's `px-*` wins.
 */
export const PaginationIconOnlyInEveryStyle: Story = {
  render: () => (
    <div className="grid gap-3">
      {(["ltr", "rtl"] as const).map((dir) => (
        <Pagination key={dir} dir={dir} navigationLabel={dir}>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious href="#" showLabel={false} />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#">1</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="#" showLabel={false} />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      ))}
      <Pagination navigationLabel="caller">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              href="#"
              showLabel={false}
              className="px-3"
              data-testid="caller-previous"
            />
          </PaginationItem>
          <PaginationItem>
            <PaginationNext
              href="#"
              showLabel={false}
              className="px-3"
              data-testid="caller-next"
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
      <Pagination navigationLabel="replica">
        <PaginationContent>
          <PaginationItem>
            <UpstreamPaginationPrevious href="#" data-testid="replica" />
          </PaginationItem>
          <PaginationItem>
            <PaginationPrevious href="#" data-testid="labelled" />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  ),
  play: async ({ canvas }) => {
    for (const dir of ["ltr", "rtl"]) {
      const nav = canvas.getByRole("navigation", { name: dir })
      const square = within(nav)
        .getByRole("link", { name: "1" })
        .getBoundingClientRect()
      for (const name of ["Go to previous page", "Go to next page"]) {
        const link = within(nav).getByRole("link", { name })
        const box = link.getBoundingClientRect()
        const icon = link.querySelector("svg")!.getBoundingClientRect()
        await expect([box.width, box.height]).toEqual([
          square.width,
          square.height,
        ])
        await expect(link.textContent).toBe("")
        await expect(
          Math.abs(icon.left + icon.width / 2 - (box.left + box.width / 2))
        ).toBeLessThan(0.6)
      }
    }
    const padding = (id: string) => {
      const style = getComputedStyle(canvas.getByTestId(id))
      return [style.paddingLeft, style.paddingRight]
    }
    await expect(padding("caller-previous")).toEqual(["12px", "12px"])
    await expect(padding("caller-next")).toEqual(["12px", "12px"])
    await expect(padding("labelled")).toEqual(padding("replica"))
    await expect(canvas.getByTestId("labelled")).toHaveTextContent("Previous")
  },
}
