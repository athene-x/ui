import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import { useState } from "react"
import { expect, fn, screen, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Kbd } from "@athene-x/ui/components/kbd"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@athene-x/ui/components/tooltip"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
  wait,
} from "../internal/story"

const meta = {
  title: "Components/Tooltip",
  component: Tooltip,
} satisfies Meta<typeof Tooltip>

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

function SearchIcon() {
  return (
    <IconPlaceholder
      lucide="SearchIcon"
      tabler="IconSearch"
      hugeicons="SearchIcon"
      phosphor="MagnifyingGlassIcon"
      remixicon="RiSearchLine"
      aria-hidden="true"
    />
  )
}

export const Keyboard: Story = {
  render: () => (
    <div className="flex gap-3">
      <Tooltip>
        <TooltipTrigger
          render={<Button variant="ghost" size="icon" aria-label="Search" />}
        >
          <SearchIcon />
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={8}>
          Search
        </TooltipContent>
      </Tooltip>
      <Button variant="outline">Next action</Button>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Search" })
    await expect(screen.queryByText("Search")).toBeNull()
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    const hint = await screen.findByText("Search")
    await settle(hint)
    await expect(
      hint.parentElement!.getBoundingClientRect().top -
        trigger.getBoundingClientRect().bottom
    ).toBeCloseTo(8, 0)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(hint).not.toBeInTheDocument())
    await expect(trigger).toHaveFocus()
    await userEvent.tab()
    await expect(
      canvas.getByRole("button", { name: "Next action" })
    ).toHaveFocus()
  }),
}

export const HoverGroup: Story = {
  render: () => (
    <TooltipProvider delay={350}>
      <div className="flex gap-2">
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" />}>
            Archive
          </TooltipTrigger>
          <TooltipContent side="bottom" spacing="sm">
            Archive conversation
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" />}>
            Search
          </TooltipTrigger>
          <TooltipContent side="bottom" spacing="sm">
            Find a conversation <Kbd>/</Kbd>
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const archive = canvas.getByRole("button", { name: "Archive" })
    const search = canvas.getByRole("button", { name: "Search" })
    await userEvent.hover(archive)
    await expect(screen.queryByText("Archive conversation")).toBeNull()
    const firstHint = await screen.findByText("Archive conversation")
    await userEvent.unhover(archive)
    await userEvent.hover(search)
    const secondHint = await screen.findByText("Find a conversation")
    await waitFor(() => expect(firstHint).not.toBeInTheDocument())
    await expect(secondHint).toHaveAttribute("data-instant", "delay")
    await expect(secondHint.querySelector("kbd")).toHaveTextContent("/")
    await userEvent.unhover(search)
    await waitFor(() => expect(secondHint).not.toBeInTheDocument())
  }),
}

// `wrap-anywhere` is the caller's: upstream's content does not break a long
// word.
export const NarrowTranslated: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" size="icon" aria-label="ค้นหาผู้รับ" />}
      >
        <SearchIcon />
      </TooltipTrigger>
      <TooltipContent
        side="bottom"
        align="start"
        className="max-w-32 wrap-anywhere"
      >
        ส่งอีเมลไปยัง CustomerNotificationPreferencesWithoutSpaces
      </TooltipContent>
    </Tooltip>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole("button", { name: "ค้นหาผู้รับ" })).toHaveFocus()
    const hint = await screen.findByText(
      "ส่งอีเมลไปยัง CustomerNotificationPreferencesWithoutSpaces"
    )
    await settle(hint)
    await waitFor(() => expect(hint.getBoundingClientRect().width).toBe(128))
    await expect(hint.scrollWidth).toBe(hint.clientWidth)
    await expect(hint).toHaveAttribute("data-align", "start")
  }),
}

export const DisabledTrigger: Story = {
  render: () => (
    <Tooltip disabled>
      <TooltipTrigger
        render={<Button variant="outline" disabled focusableWhenDisabled />}
        delay={0}
      >
        Send report
      </TooltipTrigger>
      <TooltipContent>Send the report</TooltipContent>
    </Tooltip>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const disabled = canvas.getByRole("button", { name: "Send report" })
    await userEvent.tab()
    await expect(disabled).toHaveFocus()
    await expect(disabled).toHaveAttribute("aria-disabled", "true")
    await expect(disabled).toHaveAttribute("data-disabled")
    // With no delay an enabled tooltip is open well within this.
    await wait(100)
    await expect(
      document.body.querySelector('[data-slot="tooltip-content"]')
    ).toBeNull()
  }),
}

const openChange = fn()

export const Controlled: Story = {
  beforeEach: () => {
    openChange.mockClear()
  },
  render: function ControlledExample() {
    const [open, setOpen] = useState(false)
    return (
      <div className="flex gap-3">
        <Tooltip
          open={open}
          onOpenChange={(next, details) => {
            openChange(next, details)
            setOpen(next)
          }}
        >
          <TooltipTrigger render={<Button variant="outline" />}>
            Sync
          </TooltipTrigger>
          <TooltipContent side="bottom">
            Last synced a minute ago
          </TooltipContent>
        </Tooltip>
        <Button onClick={() => setOpen(true)}>Show hint</Button>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show hint" }))
    const hint = await screen.findByText("Last synced a minute ago")
    await expect(hint).toHaveAttribute("data-slot", "tooltip-content")
    await expect(hint).not.toHaveAttribute("data-spacing")
    await expect(openChange).not.toHaveBeenCalled()
    await userEvent.keyboard("{Escape}")
    await expect(openChange).toHaveBeenLastCalledWith(false, expect.anything())
    await waitFor(() => expect(hint).not.toBeInTheDocument())
    await userEvent.hover(canvas.getByRole("button", { name: "Sync" }))
    await waitFor(() =>
      expect(openChange).toHaveBeenLastCalledWith(true, expect.anything())
    )
    const reopened = await screen.findByText("Last synced a minute ago")
    await waitFor(() => expect(reopened).toBeVisible())
  }),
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
      <Tooltip open={open}>
        <TooltipTrigger>Trigger</TooltipTrigger>
        {target && anchor && (
          <TooltipContent
            data-testid="passed"
            side="bottom"
            className="w-72"
            container={target}
            anchor={anchor}
            collisionPadding={40}
            keepMounted
          >
            Details
          </TooltipContent>
        )}
      </Tooltip>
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

const tooltipHandle = TooltipPrimitive.createHandle<{ name: string }>()

// The type of the payload reaches the root's render function: `payload.name`
// does not typecheck unless `Tooltip` and `TooltipTrigger` pass it on.
export const Payload: Story = {
  render: () => (
    <div className="flex h-60 items-start justify-center">
      <TooltipTrigger
        handle={tooltipHandle}
        payload={{ name: "Mia" }}
        delay={0}
      >
        Who
      </TooltipTrigger>
      <Tooltip handle={tooltipHandle}>
        {({ payload }) => (
          <TooltipContent>Member: {payload?.name}</TooltipContent>
        )}
      </Tooltip>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Who" })
    await userEvent.hover(trigger)
    await screen.findByText("Member: Mia")
    await userEvent.unhover(trigger)
    await waitFor(() => expect(screen.queryByText("Member: Mia")).toBeNull())
  }),
}

// Upstream's TooltipContent, copied from its tooltip.tsx
// (scripts/replicas.test.ts keeps the copy equal), to compare with.
// upstream-replica: tooltip TooltipContent
function UpstreamTooltipContent({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(
            "cn-tooltip-content cn-tooltip-content-logical z-50 w-fit max-w-xs origin-(--transform-origin) bg-foreground text-background",
            className
          )}
          {...props}
        >
          {children}
          <TooltipPrimitive.Arrow className="cn-tooltip-arrow cn-tooltip-arrow-logical z-50 bg-foreground fill-foreground data-[side=bottom]:top-1 data-[side=left]:top-1/2! data-[side=left]:-right-1 data-[side=left]:-translate-y-1/2 data-[side=right]:top-1/2! data-[side=right]:-left-1 data-[side=right]:-translate-y-1/2 data-[side=top]:-bottom-2.5" />
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}
// end upstream-replica

function OursAndUpstream() {
  const [upstream, setUpstream] = useState(false)
  return (
    <div className="flex h-40 items-end justify-center">
      <div hidden>
        <button
          type="button"
          data-testid="show-upstream"
          onClick={() => setUpstream(true)}
        >
          upstream
        </button>
      </div>
      <Tooltip key={String(upstream)} open>
        <TooltipTrigger render={<Button variant="outline" />}>
          Reply
        </TooltipTrigger>
        {upstream ? (
          <UpstreamTooltipContent data-testid="upstream">
            Reply to message
          </UpstreamTooltipContent>
        ) : (
          <TooltipContent data-testid="ours">Reply to message</TooltipContent>
        )}
      </Tooltip>
    </div>
  )
}

// Runs in every style: with upstream's props only, the same attributes, and
// the same computed style and box for the open popup and its arrow.
export const TooltipMatchesUpstream: Story = {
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

export const TooltipSpacingInEveryStyle: Story = {
  render: () => (
    <div className="flex h-40 items-end gap-40 px-40">
      {spaced.map((id) => {
        const Content =
          id === "replica" ? UpstreamTooltipContent : TooltipContent
        return (
          <Tooltip key={id} open>
            <TooltipTrigger render={<Button variant="outline" />}>
              {id}
            </TooltipTrigger>
            <Content
              data-testid={id}
              {...((id === "sm" || id === "caller") && { spacing: "sm" })}
              className={id === "caller" ? "p-6" : undefined}
            >
              {id}
            </Content>
          </Tooltip>
        )
      })}
    </div>
  ),
  play: async () => {
    const padding = async (id: string) => {
      const style = getComputedStyle(await findPopup(id))
      return [style.paddingTop, style.paddingLeft]
    }
    // Upstream's py-1.5 px-3 in every style; one step under it is py-1 px-2
    // (plan M2c, decision C1).
    await expect(await padding("replica")).toEqual(["6px", "12px"])
    await expect(await padding("default")).toEqual(["6px", "12px"])
    await expect(await padding("sm")).toEqual(["4px", "8px"])
    await expect(await padding("caller")).toEqual(["24px", "24px"])
    await expect(screen.getByTestId("default")).not.toHaveAttribute(
      "data-spacing"
    )
    await expect(screen.getByTestId("sm")).toHaveAttribute("data-spacing", "sm")
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="flex h-40 items-end gap-40 px-40">
      {(["default", "sm"] as const).map((spacing) => (
        <Tooltip key={spacing} open>
          <TooltipTrigger render={<Button variant="outline" />}>
            {spacing}
          </TooltipTrigger>
          <TooltipContent spacing={spacing}>Spacing {spacing}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  ),
  // Not a reference play: axe checks the open popups in every style, after
  // this has seen them.
  play: async () => {
    for (const text of ["Spacing default", "Spacing sm"]) {
      await settle(await screen.findByText(text))
    }
  },
}

export const MatrixDark: Story = inDark(Matrix)

const submit = fn()

// The `type="button"` comes from Base UI's trigger; nothing of ours sets it.
export const InForm: Story = {
  beforeEach: () => {
    submit.mockClear()
  },
  render: () => (
    <form
      className="flex gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <Tooltip>
        <TooltipTrigger className="rounded-md px-2 underline">
          What is a workspace?
        </TooltipTrigger>
        <TooltipContent keepMounted>A shared place for a team</TooltipContent>
      </Tooltip>
      <Button type="submit">Create</Button>
    </form>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "What is a workspace?" })
    // The default trigger does not submit the form around it.
    await expect(trigger).toHaveAttribute("type", "button")
    await expect(trigger).toHaveAttribute("data-slot", "tooltip-trigger")
    await expect(trigger).toHaveClass("underline")
    // Kept in the page while closed.
    const hint = screen.getByText("A shared place for a team")
    await expect(hint).not.toBeVisible()
    await userEvent.click(trigger)
    await expect(submit).not.toHaveBeenCalled()
    await userEvent.click(canvas.getByRole("button", { name: "Create" }))
    await expect(submit).toHaveBeenCalledTimes(1)
  }),
}
