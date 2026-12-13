import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import type * as React from "react"
import { useState } from "react"
import { expect, userEvent, within } from "storybook/test"

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@athene-x/ui/components/attachment"
import { Button } from "@athene-x/ui/components/button"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Attachment",
  component: Attachment,
} satisfies Meta<typeof Attachment>
export default meta
type Story = StoryObj<typeof meta>

// upstream-replica: attachment attachmentVariants Attachment attachmentMediaVariants AttachmentMedia AttachmentContent AttachmentTitle AttachmentDescription AttachmentActions AttachmentAction AttachmentTrigger AttachmentGroup
const upstreamAttachmentVariants = cva(
  "cn-attachment group/attachment relative flex max-w-full min-w-0 shrink-0 flex-wrap border bg-card text-card-foreground transition-colors has-[>a,>button]:hover:bg-muted/50 data-[state=error]:border-destructive/30 data-[state=idle]:border-dashed",
  {
    variants: {
      size: {
        default: "cn-attachment-size-default",
        sm: "cn-attachment-size-sm",
        xs: "cn-attachment-size-xs",
      },
      orientation: {
        horizontal: "cn-attachment-orientation-horizontal items-center",
        vertical: "cn-attachment-orientation-vertical flex-col",
      },
    },
  }
)

function UpstreamAttachment({
  className,
  state = "done",
  size = "default",
  orientation = "horizontal",
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof upstreamAttachmentVariants> & {
    state?: "idle" | "uploading" | "processing" | "error" | "done"
  }) {
  return (
    <div
      data-slot="attachment"
      data-state={state}
      data-size={size}
      data-orientation={orientation}
      className={cn(
        upstreamAttachmentVariants({ size, orientation }),
        className
      )}
      {...props}
    />
  )
}

const upstreamAttachmentMediaVariants = cva(
  "cn-attachment-media relative flex aspect-square shrink-0 items-center justify-center overflow-hidden group-data-[state=error]/attachment:bg-destructive/10 group-data-[state=error]/attachment:text-destructive [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        icon: "cn-attachment-media-variant-icon",
        image:
          "cn-attachment-media-variant-image *:[img]:aspect-square *:[img]:w-full *:[img]:object-cover",
      },
    },
    defaultVariants: {
      variant: "icon",
    },
  }
)

function UpstreamAttachmentMedia({
  className,
  variant = "icon",
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof upstreamAttachmentMediaVariants>) {
  return (
    <div
      data-slot="attachment-media"
      data-variant={variant}
      className={cn(upstreamAttachmentMediaVariants({ variant }), className)}
      {...props}
    />
  )
}

function UpstreamAttachmentContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="attachment-content"
      className={cn(
        "cn-attachment-content max-w-full min-w-0 flex-1",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAttachmentTitle({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="attachment-title"
      className={cn(
        "cn-attachment-title block max-w-full min-w-0 truncate group-data-[state=processing]/attachment:shimmer group-data-[state=uploading]/attachment:shimmer",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAttachmentDescription({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="attachment-description"
      className={cn(
        "cn-attachment-description block min-w-0 truncate text-muted-foreground group-data-[state=error]/attachment:text-destructive/80",
        "max-w-full",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAttachmentActions({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="attachment-actions"
      className={cn(
        "cn-attachment-actions flex shrink-0 items-center",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAttachmentAction({
  className,
  variant,
  size = "icon-xs",
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      data-slot="attachment-action"
      variant={variant ?? "ghost"}
      size={size}
      className={cn("cn-attachment-action", className)}
      {...props}
    />
  )
}

function UpstreamAttachmentTrigger({
  className,
  render,
  type,
  ...props
}: useRender.ComponentProps<"button">) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        type: render ? type : (type ?? "button"),
        className: cn(
          "cn-attachment-trigger absolute inset-0 z-10 outline-none",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "attachment-trigger",
    },
  })
}

function UpstreamAttachmentGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="attachment-group"
      className={cn(
        "cn-attachment-group flex min-w-0 scroll-fade-x snap-x snap-mandatory scrollbar-none overflow-x-auto overscroll-x-contain *:data-[slot=attachment]:flex-none *:data-[slot=attachment]:snap-start",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

const FileIcon = () => (
  <IconPlaceholder
    lucide="CopyIcon"
    tabler="IconCopy"
    hugeicons="Copy01Icon"
    phosphor="CopyIcon"
    remixicon="RiFileCopyLine"
  />
)

const RemoveIcon = () => (
  <IconPlaceholder
    lucide="XIcon"
    tabler="IconX"
    hugeicons="Cancel01Icon"
    phosphor="XIcon"
    remixicon="RiCloseLine"
  />
)

const image =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"

const states = ["idle", "uploading", "processing", "error", "done"] as const

const labels = {
  idleLabel: "Ready to upload",
  uploadingLabel: "Uploading",
  processingLabel: "Processing",
  errorLabel: "Upload failed",
  doneLabel: "Uploaded",
}

export const Matrix: Story = {
  render: () => (
    <div className="flex w-96 flex-wrap items-start gap-3">
      {(["horizontal", "vertical"] as const).flatMap((orientation) =>
        states.map((state) => (
          <Attachment
            key={orientation + state}
            orientation={orientation}
            state={state}
            {...labels}
          >
            <AttachmentMedia>
              <FileIcon />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{state}.csv</AttachmentTitle>
            </AttachmentContent>
          </Attachment>
        ))
      )}
    </div>
  ),
}

export const MatrixDark: Story = inDark(Matrix)

export const Actions: Story = {
  render: function Example() {
    const [opened, setOpened] = useState(false)
    const [removed, setRemoved] = useState(false)
    return (
      <div className="grid w-60 gap-2">
        {!removed && (
          <Attachment size="sm" className="w-full">
            <AttachmentMedia>
              <FileIcon />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>export.csv</AttachmentTitle>
            </AttachmentContent>
            <AttachmentTrigger
              openLabel="Open export"
              onClick={() => setOpened(true)}
            />
            <AttachmentActions>
              <AttachmentAction
                actionLabel="Remove export"
                onClick={() => setRemoved(true)}
              >
                <RemoveIcon />
              </AttachmentAction>
            </AttachmentActions>
          </Attachment>
        )}
        {opened && <p>Preview opened</p>}
        {removed && <p>Attachment removed</p>}
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const open = canvas.getByRole("button", { name: "Open export" })
    const remove = canvas.getByRole("button", { name: "Remove export" })
    await userEvent.tab()
    await expect(open).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByText("Preview opened")).toBeVisible()
    await userEvent.click(remove)
    await expect(canvas.getByText("Attachment removed")).toBeVisible()
    await expect(
      canvas.queryByRole("button", { name: "Open export" })
    ).toBeNull()
  }),
}

export const UploadStates: Story = {
  render: () => (
    <div className="grid w-72 gap-2">
      {states.map((state) => (
        <Attachment key={state} data-testid={state} state={state} {...labels}>
          <AttachmentContent>
            <AttachmentTitle>{state}.csv</AttachmentTitle>
          </AttachmentContent>
        </Attachment>
      ))}
      <Attachment data-testid="busy" state="uploading" aria-busy>
        <AttachmentTitle>busy.csv</AttachmentTitle>
      </Attachment>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    for (const state of states) {
      const card = canvas.getByTestId(state)
      const status = within(card).getByRole("status")
      await expect(status.tagName).toBe("OUTPUT")
      await expect(status).toHaveAttribute("data-slot", "attachment-status")
      await expect(status).toHaveTextContent(labels[`${state}Label`])
      await expect(status).toBeVisible()
      // Ours are not passed to the element, and `aria-busy` is the caller's.
      await expect(card).not.toHaveAttribute(`${state}label`)
      await expect(card).not.toHaveAttribute("aria-busy")
    }
    await expect(canvas.getByTestId("busy")).toHaveAttribute(
      "aria-busy",
      "true"
    )
    const color = (state: string) =>
      getComputedStyle(within(canvas.getByTestId(state)).getByRole("status"))
        .color
    await expect(color("error")).not.toBe(color("done"))
    await expect(getComputedStyle(canvas.getByTestId("idle")).borderStyle).toBe(
      "dashed"
    )
  }),
}

/** The status exists only when the label of the current `state` is passed. */
export const StatusOnlyWithLabel: Story = {
  render: () => (
    <div className="grid w-72 gap-2">
      {states.map((state) => (
        <div key={state} className="grid gap-2">
          <Attachment
            data-testid={`${state}-own`}
            state={state}
            {...{ [`${state}Label`]: labels[`${state}Label`] }}
          >
            <AttachmentTitle>Own</AttachmentTitle>
          </Attachment>
          <Attachment
            data-testid={`${state}-others`}
            state={state}
            {...{ ...labels, [`${state}Label`]: undefined }}
          >
            <AttachmentTitle>Others</AttachmentTitle>
          </Attachment>
          <Attachment data-testid={`${state}-none`} state={state}>
            <AttachmentTitle>None</AttachmentTitle>
          </Attachment>
        </div>
      ))}
      <Attachment data-testid="empty" doneLabel="">
        <AttachmentTitle>Empty</AttachmentTitle>
      </Attachment>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const status = (id: string) =>
      within(canvas.getByTestId(id)).queryByRole("status")
    for (const state of states) {
      await expect(status(`${state}-own`)).toHaveTextContent(
        labels[`${state}Label`]
      )
      await expect(status(`${state}-others`)).toBeNull()
      await expect(status(`${state}-none`)).toBeNull()
    }
    // An empty label keeps the element, without taking a line.
    await expect(status("empty")).toBeEmptyDOMElement()
    await expect(canvas.getByTestId("empty").offsetHeight).toBe(
      canvas.getByTestId("done-none").offsetHeight
    )
  }),
}

export const StatusAcrossStates: Story = {
  render: function Example() {
    const [state, setState] = useState<(typeof states)[number]>("uploading")
    return (
      <div className="grid w-72 gap-2">
        <Attachment
          state={state}
          uploadingLabel="Uploading"
          processingLabel="Processing"
        >
          <AttachmentContent>
            <AttachmentTitle>report.csv</AttachmentTitle>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction
              actionLabel="Next step"
              onClick={() =>
                setState(state === "uploading" ? "processing" : "done")
              }
            >
              <RemoveIcon />
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Next step" })
    const status = canvas.getByRole("status")
    await userEvent.click(button)
    // The same element stays, so the change is announced.
    await expect(canvas.getByRole("status")).toBe(status)
    await expect(status).toHaveTextContent("Processing")
    await userEvent.click(button)
    await expect(canvas.queryByRole("status")).toBeNull()
    // Removing the status does not remount the caller's children.
    await expect(canvas.getByRole("button", { name: "Next step" })).toBe(button)
    await expect(button).toHaveFocus()
  }),
}

/** Upstream's `dangerouslySetInnerHTML` still works without a status. */
export const RawHtml: Story = {
  render: () => (
    <Attachment
      data-testid="raw"
      uploadingLabel="Uploading"
      dangerouslySetInnerHTML={{ __html: "<b>report.csv</b>" }}
    />
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.getByTestId("raw").innerHTML).toBe("<b>report.csv</b>")
  }),
}

export const TriggerNaming: Story = {
  render: function Example() {
    const [downloads, setDownloads] = useState(0)
    const [opens, setOpens] = useState(0)
    return (
      <div className="grid w-72 gap-2">
        <Attachment size="sm">
          <AttachmentContent>
            <AttachmentTitle>Locked.csv</AttachmentTitle>
          </AttachmentContent>
          <AttachmentTrigger
            disabled
            openLabel="Open locked file"
            onClick={() => setOpens(opens + 1)}
          />
          <AttachmentActions>
            <AttachmentAction
              actionLabel="Download locked file"
              onClick={() => setDownloads(downloads + 1)}
            >
              <RemoveIcon />
            </AttachmentAction>
            <AttachmentAction actionLabel="Ours" aria-label="Caller's action">
              <RemoveIcon />
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
        <Attachment size="sm">
          <AttachmentTitle>Named.csv</AttachmentTitle>
          <AttachmentTrigger openLabel="Ours" aria-label="Caller's trigger" />
        </Attachment>
        <Attachment size="sm">
          <AttachmentTitle>Linked.csv</AttachmentTitle>
          <AttachmentTrigger
            openLabel="Ours"
            render={<a href="#linked" aria-label="Caller's link" />}
          />
        </Attachment>
        <Attachment size="sm">
          <AttachmentTrigger render={<a href="#report">Quarterly report</a>} />
        </Attachment>
        {/* A trigger with no name fails axe, as upstream's does. */}
        <div hidden>
          <AttachmentTrigger data-testid="bare" />
          <AttachmentAction data-testid="bare-action" aria-label={undefined}>
            x
          </AttachmentAction>
        </div>
        <output aria-label="Downloads">{downloads}</output>
        <output aria-label="Opens">{opens}</output>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const locked = canvas.getByRole("button", { name: "Open locked file" })
    await expect(locked).toBeDisabled()
    await expect(locked).toHaveAttribute("type", "button")
    await expect(locked).toHaveAttribute("data-slot", "attachment-trigger")
    await expect(locked).not.toHaveAttribute("openlabel")
    await userEvent.click(locked, { pointerEventsCheck: 0 })
    await expect(canvas.getByLabelText("Opens")).toHaveTextContent("0")

    // Actions sit above the trigger that covers the card.
    const download = canvas.getByRole("button", {
      name: "Download locked file",
    })
    await expect(download).toHaveAttribute("data-slot", "attachment-action")
    await expect(download).not.toHaveAttribute("actionlabel")
    await userEvent.click(download)
    await expect(canvas.getByLabelText("Downloads")).toHaveTextContent("1")

    // A caller's `aria-label` wins over our labels.
    await canvas.findByRole("button", { name: "Caller's action" })
    await canvas.findByRole("button", { name: "Caller's trigger" })
    await canvas.findByRole("link", { name: "Caller's link" })
    await expect(canvas.queryByRole("button", { name: "Ours" })).toBeNull()

    // A rendered link is named by its own content and is not a button.
    const link = canvas.getByRole("link", { name: "Quarterly report" })
    await expect(link).not.toHaveAttribute("aria-label")
    await expect(link).not.toHaveAttribute("type")

    // Tab goes on from the actions to the next cards' triggers.
    download.focus()
    await userEvent.tab()
    await expect(
      canvas.getByRole("button", { name: "Caller's action" })
    ).toHaveFocus()
    await userEvent.tab()
    await expect(
      canvas.getByRole("button", { name: "Caller's trigger" })
    ).toHaveFocus()
    await userEvent.tab()
    await expect(
      canvas.getByRole("link", { name: "Caller's link" })
    ).toHaveFocus()
    await userEvent.tab()
    await expect(link).toHaveFocus()

    // Without our props there is no name of ours.
    await expect(canvas.getByTestId("bare")).not.toHaveAttribute("aria-label")
    await expect(canvas.getByTestId("bare-action")).not.toHaveAttribute(
      "aria-label"
    )
  }),
}

type Parts = {
  Attachment: typeof Attachment
  AttachmentGroup: typeof AttachmentGroup
  AttachmentMedia: typeof AttachmentMedia
  AttachmentContent: typeof AttachmentContent
  AttachmentTitle: typeof AttachmentTitle
  AttachmentDescription: typeof AttachmentDescription
  AttachmentActions: typeof AttachmentActions
  AttachmentAction: typeof AttachmentAction
  AttachmentTrigger: typeof AttachmentTrigger
}

function AllParts(parts: Parts) {
  return (
    <div className="grid w-80 gap-2">
      <parts.AttachmentGroup>
        {states.map((state) => (
          <parts.Attachment key={state} state={state}>
            <parts.AttachmentMedia>
              <FileIcon />
            </parts.AttachmentMedia>
            <parts.AttachmentContent>
              <parts.AttachmentTitle>{state}.csv</parts.AttachmentTitle>
              <parts.AttachmentDescription>1 KB</parts.AttachmentDescription>
            </parts.AttachmentContent>
          </parts.Attachment>
        ))}
      </parts.AttachmentGroup>
      {(["default", "sm", "xs"] as const).flatMap((size) =>
        (["horizontal", "vertical"] as const).map((orientation) => (
          <parts.Attachment
            key={size + orientation}
            size={size}
            orientation={orientation}
          >
            <parts.AttachmentMedia variant="image">
              <img src={image} alt="" />
            </parts.AttachmentMedia>
            <parts.AttachmentContent>
              <parts.AttachmentTitle>{size}.png</parts.AttachmentTitle>
            </parts.AttachmentContent>
            <parts.AttachmentActions>
              <parts.AttachmentAction aria-label="Remove">
                <RemoveIcon />
              </parts.AttachmentAction>
            </parts.AttachmentActions>
            <parts.AttachmentTrigger aria-label="Open" />
          </parts.Attachment>
        ))
      )}
      <parts.Attachment className="p-4">
        <parts.AttachmentTitle>Link.csv</parts.AttachmentTitle>
        <parts.AttachmentTrigger
          render={<a href="#link" aria-label="Open link" />}
        />
      </parts.Attachment>
    </div>
  )
}

export const AttachmentMatchesUpstream: Story = {
  render: () => (
    // Hidden from axe: upstream's own description colour fails contrast.
    <div className="flex items-start gap-4" aria-hidden="true" inert>
      <div data-testid="ours">
        <AllParts
          Attachment={Attachment}
          AttachmentGroup={AttachmentGroup}
          AttachmentMedia={AttachmentMedia}
          AttachmentContent={AttachmentContent}
          AttachmentTitle={AttachmentTitle}
          AttachmentDescription={AttachmentDescription}
          AttachmentActions={AttachmentActions}
          AttachmentAction={AttachmentAction}
          AttachmentTrigger={AttachmentTrigger}
        />
      </div>
      <div data-testid="replica">
        <AllParts
          Attachment={UpstreamAttachment}
          AttachmentGroup={UpstreamAttachmentGroup}
          AttachmentMedia={UpstreamAttachmentMedia}
          AttachmentContent={UpstreamAttachmentContent}
          AttachmentTitle={UpstreamAttachmentTitle}
          AttachmentDescription={UpstreamAttachmentDescription}
          AttachmentActions={UpstreamAttachmentActions}
          AttachmentAction={UpstreamAttachmentAction}
          AttachmentTrigger={UpstreamAttachmentTrigger}
        />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const replica = canvas.getByTestId("replica")
    // Not `innerHTML`: a button label of ours moves `aria-label` in the order.
    await expect(
      ours.firstElementChild!.isEqualNode(replica.firstElementChild)
    ).toBe(true)
    await expectSameSnapshot(snapshot(ours), snapshot(replica))
  },
}

/**
 * The status takes its own line under the card's content, in the style's
 * description size, without widening the card.
 */
export const AttachmentStatusInEveryStyle: Story = {
  render: () => (
    <div className="flex w-96 flex-col items-start gap-2">
      {(["horizontal", "vertical"] as const).map((orientation) => (
        <div key={orientation} className="flex flex-col items-start gap-2">
          {[undefined, "Uploading the file to the server"].map((label) => (
            <Attachment
              key={label ?? "none"}
              data-testid={`${orientation}-${label ? "status" : "plain"}`}
              orientation={orientation}
              state="uploading"
              uploadingLabel={label}
            >
              <AttachmentMedia>
                <FileIcon />
              </AttachmentMedia>
              <AttachmentContent>
                <AttachmentTitle>a.csv</AttachmentTitle>
              </AttachmentContent>
            </Attachment>
          ))}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const orientation of ["horizontal", "vertical"]) {
      const card = canvas.getByTestId(`${orientation}-status`)
      const status = within(card).getByRole("status")
      const content = card.querySelector('[data-slot="attachment-content"]')!
      await expect(card.offsetWidth).toBe(
        canvas.getByTestId(`${orientation}-plain`).offsetWidth
      )
      await expect(status.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        content.getBoundingClientRect().bottom
      )
      await expect(status.scrollWidth).toBeLessThanOrEqual(status.clientWidth)
      await expect(getComputedStyle(status).fontSize).toBe("12px")
      await expect(getComputedStyle(status).paddingLeft).toBe(
        orientation === "vertical" ? "4px" : "0px"
      )
    }
  },
}
