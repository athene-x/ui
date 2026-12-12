import { PreviewCard as PreviewCardPrimitive } from "@base-ui/react/preview-card"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import { useState } from "react"
import { expect, fn, screen, userEvent, waitFor } from "storybook/test"

import { Avatar, AvatarFallback } from "@athene-x/ui/components/avatar"
import { Button } from "@athene-x/ui/components/button"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@athene-x/ui/components/hover-card"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Hover Card",
  component: HoverCard,
} satisfies Meta<typeof HoverCard>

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

export const Keyboard: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <HoverCard>
        <HoverCardTrigger href="#profile">Mia Rodriguez</HoverCardTrigger>
        <HoverCardContent align="start">
          <div className="flex items-center gap-3">
            <Avatar aria-hidden="true">
              <AvatarFallback>MR</AvatarFallback>
            </Avatar>
            <p className="font-medium">Customer profile</p>
          </div>
          <p>Contact at Lumenworks</p>
        </HoverCardContent>
      </HoverCard>
      <a id="profile" href="#company">
        Company details
      </a>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Mia Rodriguez" })
    await expect(screen.queryByText("Contact at Lumenworks")).toBeNull()
    await userEvent.tab()
    await expect(link).toHaveFocus()
    const panel = (await screen.findByText("Contact at Lumenworks"))
      .parentElement!
    await settle(panel)
    await expect(panel).toHaveAttribute("data-side", "bottom")
    await expect(link).toHaveAttribute("href", "#profile")
    // Upstream's sideOffset.
    await expect(
      panel.parentElement!.getBoundingClientRect().top -
        link.getBoundingClientRect().bottom
    ).toBeCloseTo(4, 0)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    await expect(link).toHaveFocus()
    await userEvent.tab()
    await expect(
      canvas.getByRole("link", { name: "Company details" })
    ).toHaveFocus()
  }),
}

export const Pointer: Story = {
  render: () => (
    <HoverCard>
      <HoverCardTrigger href="#project" delay={250} closeDelay={0}>
        Atlas
      </HoverCardTrigger>
      <HoverCardContent spacing="sm">
        Quarterly reporting project
      </HoverCardContent>
    </HoverCard>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Atlas" })
    await userEvent.hover(link)
    await expect(screen.queryByText("Quarterly reporting project")).toBeNull()
    const panel = await screen.findByText("Quarterly reporting project")
    await expect(link).not.toHaveFocus()
    await userEvent.unhover(link)
    await waitFor(() => expect(panel).not.toBeInTheDocument())
  }),
}

// `wrap-anywhere` is the caller's: upstream's content does not break a long
// word.
export const NarrowTranslated: Story = {
  render: () => (
    <HoverCard>
      <HoverCardTrigger
        render={<a href="#workspace">ดูพื้นที่ทำงาน</a>}
        className="underline"
      />
      <HoverCardContent
        spacing="sm"
        align="start"
        className="w-36 wrap-anywhere"
        render={<section />}
      >
        รายละเอียด CustomerNotificationPreferencesWithoutSpaces
      </HoverCardContent>
    </HoverCard>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole("link", { name: "ดูพื้นที่ทำงาน" })).toHaveFocus()
    const panel = await screen.findByText(
      "รายละเอียด CustomerNotificationPreferencesWithoutSpaces"
    )
    await settle(panel)
    await expect(panel.tagName).toBe("SECTION")
    await waitFor(() => expect(panel.getBoundingClientRect().width).toBe(144))
    await expect(panel.scrollWidth).toBe(panel.clientWidth)
    await expect(panel).toHaveAttribute("data-align", "start")
  }),
}

const openChange = fn()

export const Controlled: Story = {
  beforeEach: () => {
    openChange.mockClear()
  },
  render: function Example() {
    const [open, setOpen] = useState(true)
    return (
      <div className="flex items-center gap-4">
        <HoverCard
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            openChange(next)
          }}
        >
          <HoverCardTrigger href="#plan" delay={0} closeDelay={0}>
            Team plan
          </HoverCardTrigger>
          <HoverCardContent>Up to 10 members</HoverCardContent>
        </HoverCard>
        <Button variant="outline" onClick={() => setOpen(false)}>
          Hide preview
        </Button>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Team plan" })
    const panel = await screen.findByText("Up to 10 members")
    await expect(panel).toHaveAttribute("data-slot", "hover-card-content")
    await expect(panel).not.toHaveAttribute("data-spacing")
    await expect(openChange).not.toHaveBeenCalled()
    await userEvent.click(canvas.getByRole("button", { name: "Hide preview" }))
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    await userEvent.hover(link)
    await screen.findByText("Up to 10 members")
    await expect(openChange).toHaveBeenLastCalledWith(true)
    await userEvent.unhover(link)
    await waitFor(() =>
      expect(screen.queryByText("Up to 10 members")).toBeNull()
    )
    await expect(openChange).toHaveBeenLastCalledWith(false)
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
      <HoverCard open={open}>
        <HoverCardTrigger href="#details">Trigger</HoverCardTrigger>
        {target && anchor && (
          <HoverCardContent
            data-testid="passed"
            side="bottom"
            className="w-72"
            container={target}
            anchor={anchor}
            collisionPadding={40}
            keepMounted
          >
            Details
          </HoverCardContent>
        )}
      </HoverCard>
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

const cardHandle = PreviewCardPrimitive.createHandle<{ name: string }>()

// The type of the payload reaches the root's render function: `payload.name`
// does not typecheck unless `HoverCard` and `HoverCardTrigger` pass it on.
export const Payload: Story = {
  render: () => (
    <div className="flex h-60 items-start justify-center">
      <HoverCardTrigger
        handle={cardHandle}
        payload={{ name: "Mia" }}
        href="#member"
        delay={0}
        closeDelay={0}
      >
        Who
      </HoverCardTrigger>
      <HoverCard handle={cardHandle}>
        {({ payload }) => (
          <HoverCardContent>Member: {payload?.name}</HoverCardContent>
        )}
      </HoverCard>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("link", { name: "Who" })
    await userEvent.hover(trigger)
    await screen.findByText("Member: Mia")
    await userEvent.unhover(trigger)
    await waitFor(() => expect(screen.queryByText("Member: Mia")).toBeNull())
  }),
}

// Upstream's HoverCardContent, copied from its hover-card.tsx
// (scripts/replicas.test.ts keeps the copy equal), to compare with.
// upstream-replica: hover-card HoverCardContent
function UpstreamHoverCardContent({
  className,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 4,
  ...props
}: PreviewCardPrimitive.Popup.Props &
  Pick<
    PreviewCardPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <PreviewCardPrimitive.Portal data-slot="hover-card-portal">
      <PreviewCardPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <PreviewCardPrimitive.Popup
          data-slot="hover-card-content"
          className={cn(
            "cn-hover-card-content cn-hover-card-content-logical z-50 origin-(--transform-origin) outline-hidden",
            className
          )}
          {...props}
        />
      </PreviewCardPrimitive.Positioner>
    </PreviewCardPrimitive.Portal>
  )
}
// end upstream-replica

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
      <HoverCard key={String(upstream)} open>
        <HoverCardTrigger href="#profile">Profile</HoverCardTrigger>
        {upstream ? (
          <UpstreamHoverCardContent data-testid="upstream">
            Contact at Lumenworks
          </UpstreamHoverCardContent>
        ) : (
          <HoverCardContent data-testid="ours">
            Contact at Lumenworks
          </HoverCardContent>
        )}
      </HoverCard>
    </div>
  )
}

// Runs in every style: with upstream's props only, the same attributes, and
// the same computed style and box for the open popup.
export const HoverCardMatchesUpstream: Story = {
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

export const HoverCardSpacingInEveryStyle: Story = {
  render: () => (
    <div className="flex h-60 items-start gap-80 px-40">
      {spaced.map((id) => {
        const Content =
          id === "replica" ? UpstreamHoverCardContent : HoverCardContent
        return (
          <HoverCard key={id} open>
            <HoverCardTrigger href={`#${id}`}>{id}</HoverCardTrigger>
            <Content
              data-testid={id}
              {...((id === "sm" || id === "caller") && { spacing: "sm" })}
              className={id === "caller" ? "w-56 p-6" : "w-56"}
            >
              {id}
            </Content>
          </HoverCard>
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
    <div className="flex h-60 items-start gap-80 px-40">
      {(["default", "sm"] as const).map((spacing) => (
        <HoverCard key={spacing} open>
          <HoverCardTrigger href={`#${spacing}`}>{spacing}</HoverCardTrigger>
          <HoverCardContent spacing={spacing}>
            Spacing {spacing}
          </HoverCardContent>
        </HoverCard>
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
