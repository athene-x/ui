import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import { useState } from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@athene-x/ui/components/popover"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Popover",
  component: Popover,
} satisfies Meta<typeof Popover>

export default meta
type Story = StoryObj<typeof meta>

/** Waits until every animation and transition in `element` has finished. */
async function settle(element: HTMLElement) {
  await Promise.all(
    element
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished)
  )
}

async function findPopup(testId: string): Promise<HTMLElement> {
  const popup = await screen.findByTestId(testId)
  await settle(popup)
  return popup
}

export const KeyboardAndOutsidePress: Story = {
  render: () => (
    <div className="flex gap-3">
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>
          Filters
        </PopoverTrigger>
        <PopoverContent align="start" sideOffset={8}>
          <PopoverHeader>
            <PopoverTitle>Filter customers</PopoverTitle>
            <PopoverDescription>Search by company name.</PopoverDescription>
          </PopoverHeader>
          <div className="grid gap-2">
            <Label htmlFor="company-filter">Company</Label>
            <Input id="company-filter" />
          </div>
          <PopoverClose
            className="self-start"
            render={<Button variant="outline" />}
          >
            Done
          </PopoverClose>
        </PopoverContent>
      </Popover>
      <Button variant="outline">Outside action</Button>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Filters" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    const panel = await screen.findByRole("dialog", {
      name: "Filter customers",
    })
    await expect(panel).toHaveAccessibleDescription("Search by company name.")
    await waitFor(() =>
      expect(
        within(panel).getByRole("textbox", { name: "Company" })
      ).toHaveFocus()
    )
    await settle(panel)
    const positioner = panel.parentElement!
    await expect(
      positioner.getBoundingClientRect().top -
        trigger.getBoundingClientRect().bottom
    ).toBeCloseTo(8, 0)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await expect(trigger).toHaveFocus()
    await userEvent.click(trigger)
    await screen.findByRole("dialog")
    await userEvent.click(
      canvas.getByRole("button", { name: "Outside action" })
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  }),
}

// `wrap-anywhere` is the caller's: upstream's description does not break a
// long word.
export const Narrow: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        Details
      </PopoverTrigger>
      <PopoverContent
        showCloseButton
        spacing="sm"
        closeLabel="ปิด"
        className="w-40"
      >
        <PopoverHeader>
          <PopoverTitle>รายละเอียดลูกค้า</PopoverTitle>
          <PopoverDescription className="wrap-anywhere">
            CustomerNotificationPreferencesWithoutSpaces
          </PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Details" }))
    const panel = await screen.findByRole("dialog", {
      name: "รายละเอียดลูกค้า",
    })
    await settle(panel)
    await waitFor(() => expect(panel.getBoundingClientRect().width).toBe(160))
    await expect(panel.scrollWidth).toBe(panel.clientWidth)
    await userEvent.click(within(panel).getByRole("button", { name: "ปิด" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  }),
}

const openChange = fn()

export const ControlledAndKeptMounted: Story = {
  beforeEach: () => {
    openChange.mockClear()
  },
  render: function Example() {
    const [open, setOpen] = useState(false)
    return (
      <div className="flex gap-3">
        <Popover
          open={open}
          onOpenChange={(next) => {
            openChange(next)
            setOpen(next)
          }}
        >
          <PopoverTrigger render={<Button variant="outline" />}>
            Share
          </PopoverTrigger>
          <PopoverContent aria-label="Share link" keepMounted>
            <p>Anyone with the link can view.</p>
            <PopoverClose
              className="self-start"
              render={<Button variant="outline" />}
            >
              Cancel
            </PopoverClose>
          </PopoverContent>
        </Popover>
        <Button variant="outline" onClick={() => setOpen(true)}>
          Open from outside
        </Button>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Share" })
    await expect(trigger).toHaveAttribute("data-slot", "popover-trigger")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    // keepMounted leaves the closed popup in the document, hidden.
    const panel = screen.getByRole("dialog", {
      name: "Share link",
      hidden: true,
    })
    await expect(panel).not.toBeVisible()
    await expect(panel).toHaveAttribute("data-slot", "popover-content")
    await expect(panel).not.toHaveAttribute("data-spacing")

    await userEvent.click(
      canvas.getByRole("button", { name: "Open from outside" })
    )
    await waitFor(() => expect(panel).toBeVisible())
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(openChange).not.toHaveBeenCalled()
    await expect(panel.parentElement).toHaveAttribute("data-side", "bottom")

    const cancel = within(panel).getByRole("button", { name: "Cancel" })
    await expect(cancel).toHaveAttribute("data-slot", "popover-close")
    await expect(cancel).not.toHaveAttribute("data-corner-close")
    await userEvent.click(cancel)
    await expect(openChange).toHaveBeenCalledOnce()
    await expect(openChange).toHaveBeenLastCalledWith(false)
    await waitFor(() => expect(panel).not.toBeVisible())
    await expect(panel).toBeInTheDocument()

    await userEvent.click(trigger)
    await expect(openChange).toHaveBeenLastCalledWith(true)
    await waitFor(() => expect(panel).toBeVisible())
    await userEvent.keyboard("{Escape}")
    await expect(openChange).toHaveBeenLastCalledWith(false)
    await waitFor(() => expect(trigger).toHaveFocus())
    await waitFor(() => expect(panel).not.toBeVisible())
  }),
}

/** The box of an element's text, not of the element (a heading is a block). */
function textBox(element: Element) {
  const range = document.createRange()
  range.selectNodeContents(element)
  return range.getBoundingClientRect()
}

const corners = [
  { id: "corner-default", spacing: undefined, dir: "ltr" },
  { id: "corner-sm", spacing: "sm", dir: "ltr" },
  { id: "corner-rtl", spacing: undefined, dir: "rtl" },
] as const

// Runs in every style: the built-in X sits in the popup's end corner, no
// further in than the padding, and the content keeps clear of it.
export const CloseButtonInEveryStyle: Story = {
  render: () => (
    <div className="flex h-96 items-start gap-80 px-40">
      {corners.map(({ id, spacing, dir }) => (
        <Popover key={id} open>
          <PopoverTrigger render={<Button variant="outline" />}>
            {id}
          </PopoverTrigger>
          <PopoverContent
            data-testid={id}
            dir={dir}
            spacing={spacing}
            showCloseButton
            initialFocus={false}
          >
            <PopoverHeader>
              <PopoverTitle>
                A title long enough to reach the far edge of {id}
              </PopoverTitle>
            </PopoverHeader>
          </PopoverContent>
        </Popover>
      ))}
    </div>
  ),
  play: async () => {
    for (const { id, dir } of corners) {
      const popup = await findPopup(id)
      const close = within(popup).getByRole("button", { name: "Close" })
      await expect(close).toHaveAttribute("data-slot", "popover-close")
      await expect(close).toHaveAttribute("data-corner-close")
      const box = popup.getBoundingClientRect()
      const x = close.getBoundingClientRect()
      const padding = Number.parseFloat(getComputedStyle(popup).paddingTop)
      const top = x.top - box.top
      const end = dir === "rtl" ? x.left - box.left : box.right - x.right
      await expect(top).toBeGreaterThan(0)
      await expect(top).toBeLessThanOrEqual(padding)
      await expect(end).toBeCloseTo(top, 0)
      const title = textBox(popup.querySelector("[data-slot=popover-title]")!)
      if (dir === "rtl") {
        await expect(title.left).toBeGreaterThanOrEqual(x.right)
      } else {
        await expect(title.right).toBeLessThanOrEqual(x.left)
      }
    }
  },
}

function PassThroughExample() {
  const [target, setTarget] = useState<HTMLDivElement | null>(null)
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null)
  const [open, setOpen] = useState(true)
  return (
    <div className="h-60">
      <div hidden>
        <button
          type="button"
          data-testid="close"
          onClick={() => setOpen(false)}
        >
          close
        </button>
      </div>
      <Popover open={open}>
        <PopoverTrigger render={<Button variant="outline" />}>
          Trigger
        </PopoverTrigger>
        {target && anchor && (
          <PopoverContent
            data-testid="passed"
            aria-label="Passed through"
            side="bottom"
            className="w-72"
            container={target}
            anchor={anchor}
            collisionPadding={40}
            keepMounted
          >
            Details
          </PopoverContent>
        )}
      </Popover>
      <div ref={setAnchor} className="mt-10 h-4 w-40">
        {/* anchor */}
      </div>
      <div ref={setTarget} data-testid="target" />
    </div>
  )
}

// The props we pass on to Base UI's Portal and Positioner.
export const PassThrough: Story = {
  render: () => <PassThroughExample />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const popup = await findPopup("passed")
    await expect(canvas.getByTestId("target")).toContainElement(popup)
    const positioner = popup.parentElement!
    const anchor = canvas.getByTestId("target").previousElementSibling!
    await waitFor(() => {
      const box = positioner.getBoundingClientRect()
      // Under the anchor, not the trigger, at upstream's sideOffset.
      expect(box.top - anchor.getBoundingClientRect().bottom).toBeCloseTo(4, 0)
      // Centred on the anchor, the popup would cross the edge; it stops at
      // the padding instead.
      expect(box.left).toBeCloseTo(40, 0)
    })
    canvas.getByTestId("close").click()
    await waitFor(() => expect(popup).not.toBeVisible())
    await expect(popup).toBeInTheDocument()
  }),
}

const popoverHandle = PopoverPrimitive.createHandle<{ name: string }>()

// The type of the payload reaches the root's render function: `payload.name`
// does not typecheck unless `Popover` and `PopoverTrigger` pass it on.
export const Payload: Story = {
  render: () => (
    <div className="flex h-60 items-start justify-center">
      <PopoverTrigger
        handle={popoverHandle}
        payload={{ name: "Mia" }}
        render={<Button variant="outline" />}
      >
        Who
      </PopoverTrigger>
      <Popover handle={popoverHandle}>
        {({ payload }) => (
          <PopoverContent aria-label="Member">
            Member: {payload?.name}
          </PopoverContent>
        )}
      </Popover>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Who" })
    await userEvent.click(trigger)
    await screen.findByText("Member: Mia")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByText("Member: Mia")).toBeNull())
  }),
}

// Upstream's PopoverContent, copied from its popover.tsx
// (scripts/replicas.test.ts keeps the copy equal), to compare with.
// upstream-replica: popover PopoverContent
function UpstreamPopoverContent({
  className,
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  ...props
}: PopoverPrimitive.Popup.Props &
  Pick<
    PopoverPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          className={cn(
            "cn-popover-content cn-popover-content-logical z-50 w-72 origin-(--transform-origin) outline-hidden",
            className
          )}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  )
}
// end upstream-replica

function Body() {
  return (
    <PopoverHeader>
      <PopoverTitle>Dimensions</PopoverTitle>
      <PopoverDescription>Set the width of the layer.</PopoverDescription>
    </PopoverHeader>
  )
}

function OursAndUpstream() {
  const [upstream, setUpstream] = useState(false)
  return (
    <div className="flex h-60 justify-center">
      <div hidden>
        <button
          type="button"
          data-testid="show-upstream"
          onClick={() => setUpstream(true)}
        >
          upstream
        </button>
      </div>
      <Popover key={String(upstream)} open>
        <PopoverTrigger render={<Button variant="outline" />}>
          Details
        </PopoverTrigger>
        {upstream ? (
          <UpstreamPopoverContent data-testid="upstream" initialFocus={false}>
            <Body />
          </UpstreamPopoverContent>
        ) : (
          <PopoverContent data-testid="ours" initialFocus={false}>
            <Body />
          </PopoverContent>
        )}
      </Popover>
    </div>
  )
}

// Runs in every style: with upstream's props only, the same attributes, and
// the same computed style and box for the open popup and every part in it.
export const PopoverMatchesUpstream: Story = {
  render: () => <OursAndUpstream />,
  play: async ({ canvas }) => {
    const ours = await findPopup("ours")
    const names = ours.getAttributeNames()
    const style = snapshot(ours)
    canvas.getByTestId("show-upstream").click()
    const upstream = await findPopup("upstream")
    await expect(new Set(names)).toEqual(new Set(upstream.getAttributeNames()))
    await expectSameSnapshot(style, snapshot(upstream))
  },
}

const spaced = ["replica", "default", "sm", "caller"] as const

export const PopoverSpacingInEveryStyle: Story = {
  render: () => (
    <div className="flex h-96 items-start gap-80 px-40">
      {spaced.map((id) => {
        const Content =
          id === "replica" ? UpstreamPopoverContent : PopoverContent
        return (
          <Popover key={id} open>
            <PopoverTrigger render={<Button variant="outline" />}>
              {id}
            </PopoverTrigger>
            <Content
              data-testid={id}
              initialFocus={false}
              aria-label={id}
              {...((id === "sm" || id === "caller") && { spacing: "sm" })}
              className={id === "caller" ? "w-56 p-6" : "w-56"}
            >
              {id}
            </Content>
          </Popover>
        )
      })}
    </div>
  ),
  play: async () => {
    const padding = async (id: string) => {
      const style = getComputedStyle(await findPopup(id))
      return [style.paddingTop, style.paddingLeft]
    }
    const [upstream] = await padding("replica")
    // One step under the style's own padding (plan M2c, decision C1).
    const sm = { "10px": "8px", "16px": "12px" }[upstream!]
    await expect(sm).toBeDefined()
    await expect(await padding("default")).toEqual([upstream, upstream])
    await expect(await padding("sm")).toEqual([sm, sm])
    await expect(await padding("caller")).toEqual(["24px", "24px"])
    await expect(screen.getByTestId("default")).not.toHaveAttribute(
      "data-spacing"
    )
    await expect(screen.getByTestId("sm")).toHaveAttribute("data-spacing", "sm")
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="flex h-96 items-start gap-80 px-40">
      {(["default", "sm"] as const).map((spacing) => (
        <Popover key={spacing} open>
          <PopoverTrigger render={<Button variant="outline" />}>
            {spacing}
          </PopoverTrigger>
          <PopoverContent
            spacing={spacing}
            showCloseButton
            initialFocus={false}
          >
            <PopoverHeader>
              <PopoverTitle>Spacing {spacing}</PopoverTitle>
              <PopoverDescription>With the built-in X.</PopoverDescription>
            </PopoverHeader>
            <PopoverClose
              className="self-start"
              render={<Button variant="outline" />}
            >
              Done
            </PopoverClose>
          </PopoverContent>
        </Popover>
      ))}
    </div>
  ),
  // Not a reference play: axe checks the open popups in every style, after
  // this has seen them.
  play: async () => {
    for (const name of ["Spacing default", "Spacing sm"]) {
      await settle(await screen.findByRole("dialog", { name }))
    }
  },
}

export const MatrixDark: Story = inDark(Matrix)
