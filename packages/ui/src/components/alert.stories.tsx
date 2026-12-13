import type { Meta, StoryObj } from "@storybook/react-vite"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import type * as React from "react"
import { Fragment, useState } from "react"
import { expect, fn, userEvent, within } from "storybook/test"

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@athene-x/ui/components/alert"
import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Alert",
  component: Alert,
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

const variants = [
  "default",
  "brand",
  "success",
  "warning",
  "destructive",
] as const

const Info = () => (
  <IconPlaceholder
    lucide="InfoIcon"
    tabler="IconInfoCircle"
    hugeicons="InformationCircleIcon"
    phosphor="InfoIcon"
    remixicon="RiInformationLine"
  />
)

const Close = () => (
  <IconPlaceholder
    lucide="XIcon"
    tabler="IconX"
    hugeicons="Cancel01Icon"
    phosphor="XIcon"
    remixicon="RiCloseLine"
  />
)

const alertOf = (element: Element) =>
  element.closest<HTMLElement>("[data-slot=alert]")!

export const Variants: Story = {
  render: () => (
    <div className="grid w-80 gap-2">
      {variants.map((variant) => (
        <Alert variant={variant} key={variant}>
          <Info />
          <AlertTitle render={<h2>{variant}</h2>} />
          {/* Upstream's destructive description is under 4.5:1. */}
          {variant !== "destructive" && (
            <AlertDescription>
              Contact your workspace administrator.
            </AlertDescription>
          )}
        </Alert>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const alerts = canvas
      .getAllByRole("heading", { level: 2 })
      .map((title) => alertOf(title))
    // Upstream's role stays on every variant.
    await expect(canvas.getAllByRole("alert")).toEqual(alerts)
    await expect(
      new Set(alerts.map((alert) => getComputedStyle(alert).color)).size
    ).toBe(variants.length)
    for (const alert of alerts) {
      await expect(alert).not.toHaveAttribute("data-variant")
    }
  }),
}

export const Retry: Story = {
  render: function RetryExample() {
    const [message, setMessage] = useState("Your changes could not be saved.")
    return (
      <Alert variant="warning" role="group" className="w-64">
        <AlertTitle>Connection error</AlertTitle>
        <AlertDescription role="alert">{message}</AlertDescription>
        <AlertAction>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setMessage("Still offline.")}
          >
            Try again
          </Button>
        </AlertAction>
      </Alert>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const status = canvas.getByRole("alert")
    await expect(status).toHaveTextContent("Your changes could not be saved.")
    await userEvent.tab()
    const retry = canvas.getByRole("button", { name: "Try again" })
    await expect(retry).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(status).toHaveTextContent("Still offline.")
    await expect(retry).toHaveFocus()
    await expect(getComputedStyle(alertOf(status)).paddingLeft).toBe("10px")
  }),
}

export const TitleAndDescription: Story = {
  render: () => (
    <Alert className="w-80">
      <AlertTitle>Scheduled maintenance</AlertTitle>
      <AlertDescription>
        The service pauses on Sunday from 01:00 to 03:00.
      </AlertDescription>
    </Alert>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const title = canvas.getByText("Scheduled maintenance")
    const description = canvas.getByText(/pauses on Sunday/)
    await expect(getComputedStyle(title).fontSize).toBe("14px")
    await expect(getComputedStyle(title).fontWeight).toBe("500")
    await expect(getComputedStyle(description).fontSize).toBe("14px")
    await expect(
      description.getBoundingClientRect().top -
        title.getBoundingClientRect().bottom
    ).toBe(2)
    const alert = alertOf(title)
    await expect(title.getBoundingClientRect().left).toBe(
      alert.getBoundingClientRect().left +
        parseFloat(getComputedStyle(alert).borderLeftWidth) +
        10
    )
  }),
}

export const TitleOnly: Story = {
  render: () => (
    <Alert variant="success" className="w-80">
      <Info />
      <AlertTitle>Backup complete</AlertTitle>
    </Alert>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    // Upstream's icon: an svg that is a direct child, placed by the grid.
    const title = canvas.getByText("Backup complete")
    const icon = canvasElement.querySelector("svg")!
    await expect(icon.parentElement).toBe(alertOf(title))
    await expect(icon.getBoundingClientRect().width).toBe(16)
    await expect(
      title.getBoundingClientRect().left - icon.getBoundingClientRect().right
    ).toBe(8)
  }),
}

export const Compact: Story = {
  render: () => (
    <div className="grid w-80 gap-2">
      {(["default", "sm"] as const).map((spacing) => (
        <Alert key={spacing} spacing={spacing}>
          <Info />
          <AlertTitle>{spacing}</AlertTitle>
          <AlertDescription>Padding changes, text does not.</AlertDescription>
        </Alert>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const alert = (name: string) => alertOf(canvas.getByText(name))
    await expect(getComputedStyle(alert("default")).padding).toBe("8px 10px")
    await expect(getComputedStyle(alert("sm")).padding).toBe("6px 8px")
    await expect(alert("sm")).toHaveAttribute("data-spacing", "sm")
    await expect(alert("sm")).not.toHaveAttribute("spacing")
    for (const spacing of ["default", "sm"]) {
      await expect(getComputedStyle(canvas.getByText(spacing)).fontSize).toBe(
        "14px"
      )
    }
  }),
}

export const LongContent: Story = {
  render: () => (
    <Alert variant="warning" className="w-40">
      <Info />
      <AlertTitle>ใบรับรองใกล้หมดอายุ</AlertTitle>
      <AlertDescription>
        กรุณาต่ออายุใบรับรองก่อนสิ้นเดือนเพื่อไม่ให้บริการหยุดชะงัก
      </AlertDescription>
    </Alert>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const alert = canvasElement.querySelector<HTMLElement>("[data-slot=alert]")!
    await expect(alert.getBoundingClientRect().width).toBe(160)
    await expect(alert.scrollWidth).toBe(alert.clientWidth)
    const description = canvas.getByText(/กรุณาต่ออายุ/)
    await expect(description.getBoundingClientRect().height).toBeGreaterThan(
      parseFloat(getComputedStyle(description).lineHeight) * 2
    )
  }),
}

export const LinksAndParagraphs: Story = {
  render: () => (
    <Alert variant="brand" className="w-80">
      <AlertTitle>Plan limit reached</AlertTitle>
      <AlertDescription>
        <p>You have used all 5 seats on the Starter plan.</p>
        <p>
          <a href="#billing">Upgrade your plan</a> to invite more people.
        </p>
      </AlertDescription>
    </Alert>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Upgrade your plan" })
    await expect(getComputedStyle(link).textDecorationLine).toBe("underline")
    const [first, second] = canvas.getAllByText(/./, { selector: "p" })
    await expect(getComputedStyle(first!).marginBottom).toBe("16px")
    await expect(getComputedStyle(second!).marginBottom).toBe("0px")
    await userEvent.tab()
    await expect(link).toHaveFocus()
  }),
}

const dismiss = fn()

export const Dismissible: Story = {
  beforeEach: () => {
    dismiss.mockClear()
  },
  render: function DismissibleExample() {
    const [open, setOpen] = useState(true)
    if (!open) return <p>แจ้งเตือนถูกปิดแล้ว</p>
    return (
      <Alert
        variant="brand"
        className="w-80"
        role="region"
        aria-label="การแจ้งเตือน"
        render={<section />}
      >
        <Info />
        <AlertTitle>มีเวอร์ชันใหม่</AlertTitle>
        <AlertDescription>โหลดหน้าใหม่เพื่อใช้เวอร์ชันล่าสุด</AlertDescription>
        <AlertAction>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="ปิดการแจ้งเตือน"
            onClick={() => {
              dismiss()
              setOpen(false)
            }}
          >
            <Close />
          </Button>
        </AlertAction>
      </Alert>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const region = canvas.getByRole("region", { name: "การแจ้งเตือน" })
    const close = within(region).getByRole("button", {
      name: "ปิดการแจ้งเตือน",
    })
    const box = region.getBoundingClientRect()
    await expect(box.right - close.getBoundingClientRect().right).toBe(9)
    await expect(close.getBoundingClientRect().top - box.top).toBe(9)
    await userEvent.tab()
    await expect(close).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(dismiss).toHaveBeenCalledOnce()
    await expect(region).not.toBeInTheDocument()
    await expect(canvas.getByText("แจ้งเตือนถูกปิดแล้ว")).toBeVisible()
  }),
}

/** The caller's `role="status"` replaces upstream's `role="alert"`. */
export const LiveStatus: Story = {
  render: function LiveStatusExample() {
    const [saved, setSaved] = useState(false)
    return (
      <div className="grid w-80 gap-3">
        <Button className="justify-self-start" onClick={() => setSaved(true)}>
          Save
        </Button>
        <Alert
          role="status"
          variant={saved ? "success" : "default"}
          spacing="sm"
        >
          <AlertDescription>
            {saved ? "บันทึกแล้ว" : "ยังไม่ได้บันทึก"}
          </AlertDescription>
        </Alert>
        <Alert role="status" render={<output aria-label="จาก render" />}>
          <AlertDescription>พร้อมใช้งาน</AlertDescription>
        </Alert>
        <Alert>
          <AlertDescription>ข้อความด่วน</AlertDescription>
        </Alert>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [status, output] = canvas.getAllByRole("status")
    await expect(output!.tagName).toBe("OUTPUT")
    // Only the alert that was given no role has upstream's.
    await expect(canvas.getAllByRole("alert")).toEqual([
      alertOf(canvas.getByText("ข้อความด่วน")),
    ])
    await expect(status).toHaveTextContent("ยังไม่ได้บันทึก")
    const before = getComputedStyle(status!).color
    await userEvent.click(canvas.getByRole("button", { name: "Save" }))
    await expect(status).toHaveTextContent("บันทึกแล้ว")
    await expect(getComputedStyle(status!).color).not.toBe(before)
  }),
}

// The render element's own props win over the part's, and classes merge.
export const RenderProp: Story = {
  render: () => (
    <Alert
      variant="brand"
      role="region"
      title="from the part"
      render={
        <section
          aria-labelledby="danger-title"
          title="from render"
          className="mt-2"
        />
      }
    >
      <AlertTitle
        render={
          <h3 id="danger-title" className="uppercase">
            Delete workspace
          </h3>
        }
      />
      <AlertDescription render={<p />}>
        This removes every project and cannot be undone.
      </AlertDescription>
      <AlertAction render={<footer />}>
        <Button variant="outline" size="sm">
          Delete
        </Button>
      </AlertAction>
    </Alert>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const region = canvas.getByRole("region", { name: "Delete workspace" })
    await expect(region.tagName).toBe("SECTION")
    await expect(region).toHaveAttribute("data-slot", "alert")
    await expect(region).toHaveAttribute("title", "from render")
    await expect(region).toHaveClass("mt-2", "relative")
    await expect(region).not.toHaveAttribute("render")
    const title = canvas.getByRole("heading", { level: 3 })
    await expect(title).toHaveAttribute("data-slot", "alert-title")
    await expect(getComputedStyle(title).textTransform).toBe("uppercase")
    const description = canvas.getByText(/cannot be undone/)
    await expect(description.tagName).toBe("P")
    await expect(description).toHaveAttribute("data-slot", "alert-description")
    await expect(region.querySelector("footer")).toHaveAttribute(
      "data-slot",
      "alert-action"
    )
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-80 gap-2">
      {variants.map((variant) =>
        (["default", "sm"] as const).map((spacing) => (
          <Alert
            key={`${variant}-${spacing}`}
            variant={variant}
            spacing={spacing}
          >
            <Info />
            <AlertTitle>
              {variant} {spacing}
            </AlertTitle>
            {/* Upstream's destructive description is under 4.5:1. */}
            {variant !== "destructive" && (
              <AlertDescription>
                Description with <a href="#more">a link</a>.
              </AlertDescription>
            )}
            {/* A button inherits the destructive colour: under 4.5:1 in
                maia, upstream's own. */}
            {variant !== "destructive" && (
              <AlertAction>
                <Button size="xs" variant="outline">
                  Open
                </Button>
              </AlertAction>
            )}
          </Alert>
        ))
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: alert alertVariants Alert AlertTitle AlertDescription AlertAction
const upstreamAlertVariants = cva("cn-alert group/alert relative w-full", {
  variants: {
    variant: {
      default: "cn-alert-variant-default",
      destructive: "cn-alert-variant-destructive",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

function UpstreamAlert({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof upstreamAlertVariants>) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(upstreamAlertVariants({ variant }), className)}
      {...props}
    />
  )
}

function UpstreamAlertTitle({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "cn-alert-title [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "cn-alert-description [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAlertAction({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-action"
      className={cn("cn-alert-action", className)}
      {...props}
    />
  )
}
// end upstream-replica

const THEIRS = {
  Root: UpstreamAlert,
  Title: UpstreamAlertTitle,
  Description: UpstreamAlertDescription,
  Action: UpstreamAlertAction,
}
const OURS: typeof THEIRS = {
  Root: Alert,
  Title: AlertTitle,
  Description: AlertDescription,
  Action: AlertAction,
}

/** With upstream's props only, the DOM and look are upstream's. */
export const AlertMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[OURS, THEIRS].map((parts, index) => (
        <div
          key={index}
          data-testid={index ? "theirs" : "ours"}
          // Upstream's destructive description fails axe's contrast check
          // (recorded for its own example), so these are compared unseen by it.
          aria-hidden="true"
          inert
          className="grid w-80 gap-2"
        >
          {([undefined, "default", "destructive"] as const).map((variant) => (
            <parts.Root key={String(variant)} variant={variant}>
              <Info />
              <parts.Title>
                Payment <a href="#failed">failed</a>
              </parts.Title>
              <parts.Description>
                <p>Your card was declined.</p>
                <p>
                  <a href="#card">Use another card</a>.
                </p>
              </parts.Description>
              <parts.Action>
                <Button size="xs">Retry</Button>
              </parts.Action>
            </parts.Root>
          ))}
          {/* The other compositions of upstream's example, with and
              without an icon. */}
          {[false, true].map((icon) => (
            <Fragment key={String(icon)}>
              <parts.Root>
                {icon && <Info />}
                <parts.Title>Title only</parts.Title>
              </parts.Root>
              <parts.Root>
                {icon && <Info />}
                <parts.Description>Description only</parts.Description>
              </parts.Root>
              <parts.Root>
                {icon && <Info />}
                <parts.Title>Title</parts.Title>
                <parts.Description>And description</parts.Description>
              </parts.Root>
            </Fragment>
          ))}
          <parts.Root>
            <parts.Description>
              <ul className="list-inside list-disc">
                <li>A list</li>
              </ul>
            </parts.Description>
            <parts.Action>
              <Badge variant="secondary">Badge</Badge>
            </parts.Action>
          </parts.Root>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    const attributes = (root: HTMLElement) =>
      [...root.querySelectorAll("[data-slot]")].map((part) =>
        [...part.attributes].map(({ name, value }) => `${name}=${value}`)
      )
    await expect(attributes(ours)).toEqual(attributes(theirs))
  },
}

/**
 * In every style, `spacing="sm"` is one step under upstream's padding, no prop
 * is upstream's, and the caller's classes win.
 */
export const AlertSpacingInEveryStyle: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      <UpstreamAlert data-testid="replica">replica</UpstreamAlert>
      <Alert data-testid="bare">bare</Alert>
      <Alert data-testid="named" spacing="default">
        named
      </Alert>
      <Alert data-testid="sm" spacing="sm">
        sm
      </Alert>
      <Alert data-testid="caller" spacing="sm" className="p-0">
        caller
      </Alert>
    </div>
  ),
  play: async ({ canvas }) => {
    const padding = (id: string) =>
      getComputedStyle(canvas.getByTestId(id)).padding
    const replica = padding("replica")
    // One step under the style's own py and px (decision D1).
    const sm = {
      "6px 8px": "4px 6px",
      "8px 10px": "6px 8px",
      "12px 16px": "8px 12px",
    }[replica]!
    await expect(sm).toBeDefined()
    await expect(padding("bare")).toBe(replica)
    await expect(padding("named")).toBe(replica)
    await expect(padding("sm")).toBe(sm)
    await expect(padding("caller")).toBe("0px")
    await expect(canvas.getByTestId("bare")).not.toHaveAttribute("data-spacing")
    await expect(canvas.getByTestId("sm")).toHaveAttribute("data-spacing", "sm")
  },
}

const COLOURS = ["brand", "success", "warning"] as const

/**
 * In every style, a colour of ours tints the text and the description as
 * upstream's `destructive` does, and the caller's classes win on both.
 */
export const AlertVariantsInEveryStyle: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      <Alert data-testid="default">
        <AlertDescription data-testid="default-description">
          default
        </AlertDescription>
      </Alert>
      {COLOURS.map((variant) => (
        <div key={variant} className="grid gap-2">
          <Alert variant={variant} data-testid={variant}>
            <AlertDescription data-testid={`${variant}-description`}>
              {variant}{" "}
              <span
                data-testid={`${variant}-nested`}
                className="text-muted-foreground"
              >
                nested
              </span>
            </AlertDescription>
            <AlertDescription
              data-testid={`${variant}-muted-description`}
              className="text-muted-foreground"
            >
              muted
            </AlertDescription>
          </Alert>
          <Alert
            variant={variant}
            data-testid={`${variant}-caller`}
            className="text-foreground"
          >
            <AlertDescription
              data-testid={`${variant}-caller-description`}
              className="text-foreground"
            >
              caller
            </AlertDescription>
          </Alert>
          <span
            data-testid={`${variant}-token`}
            style={{ color: `var(--${variant})` }}
          />
          <span
            data-testid={`${variant}-mixed`}
            style={{
              color: `color-mix(in oklab, var(--${variant}) 90%, var(--foreground))`,
            }}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const color = (id: string) => getComputedStyle(canvas.getByTestId(id)).color
    const foreground = color("default")
    await expect(color("default-description")).not.toBe(foreground)
    for (const variant of COLOURS) {
      await expect(color(variant)).toBe(color(`${variant}-token`))
      await expect(color(`${variant}-description`)).toBe(
        color(`${variant}-mixed`)
      )
      // The tint is set through `--muted-foreground`, so muted text nested in
      // the description, or asked for on it, takes it too.
      await expect(color(`${variant}-nested`)).toBe(color(`${variant}-mixed`))
      await expect(color(`${variant}-muted-description`)).toBe(
        color(`${variant}-mixed`)
      )
      await expect(color(`${variant}-caller`)).toBe(foreground)
      await expect(color(`${variant}-caller-description`)).toBe(foreground)
      await expect(
        getComputedStyle(canvas.getByTestId(variant)).backgroundColor
      ).toBe(getComputedStyle(canvas.getByTestId("default")).backgroundColor)
    }
  },
}
