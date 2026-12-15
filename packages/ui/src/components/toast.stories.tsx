import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import { useEffect, useState } from "react"
import * as React from "react"
import { expect, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  ToastClose,
  ToastContent,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  Toast,
  Toaster,
  createToastManager,
  toast,
  useToastManager,
} from "@athene-x/ui/components/toast"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Toast",
  component: Toaster,
} satisfies Meta<typeof Toaster>

export default meta
type Story = StoryObj<typeof meta>

type Options = Parameters<ReturnType<typeof useToastManager>["add"]>[0]

// upstream-replica: toast ToastProvider ToastPortal ToastViewport Toast ToastContent ToastTitle ToastDescription ToastAction ToastClose ToastIcon ToastList Toaster
function UpstreamToastProvider({ ...props }: ToastPrimitive.Provider.Props) {
  return <ToastPrimitive.Provider {...props} />
}

function UpstreamToastPortal({ ...props }: ToastPrimitive.Portal.Props) {
  return <ToastPrimitive.Portal data-slot="toast-portal" {...props} />
}

function UpstreamToastViewport({
  className,
  ...props
}: ToastPrimitive.Viewport.Props) {
  return (
    <ToastPrimitive.Viewport
      data-slot="toast-viewport"
      className={cn(
        "pointer-events-none fixed inset-x-4 bottom-4 z-50 mx-auto w-auto max-w-sm outline-none sm:right-4 sm:left-auto sm:mx-0 sm:w-full",
        className
      )}
      {...props}
    />
  )
}

function UpstreamToast({ className, ...props }: ToastPrimitive.Root.Props) {
  return (
    <ToastPrimitive.Root
      data-slot="toast"
      className={cn(
        "cn-toast group/toast pointer-events-auto absolute right-0 bottom-0 z-[calc(1000-var(--toast-index))] w-full origin-bottom border bg-popover text-popover-foreground shadow-lg will-change-transform outline-none select-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        "[--gap:0.75rem] [--height:var(--toast-frontmost-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))]",
        "h-(--height) [transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))] [transition:transform_500ms_cubic-bezier(0.22,1,0.36,1),opacity_500ms,height_150ms]",
        "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
        "data-expanded:h-(--toast-height) data-expanded:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]",
        "data-limited:opacity-0 data-starting-style:[transform:translateY(150%)]",
        "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(150%)]",
        "data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]",
        "data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]",
        "data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]",
        "data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]",
        "data-expanded:data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]",
        "data-expanded:data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]",
        "data-expanded:data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]",
        "data-expanded:data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]",
        className
      )}
      {...props}
    />
  )
}

function UpstreamToastContent({
  className,
  ...props
}: ToastPrimitive.Content.Props) {
  return (
    <ToastPrimitive.Content
      data-slot="toast-content"
      className={cn(
        "flex h-full items-center gap-3 overflow-hidden p-4 transition-opacity duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] data-behind:opacity-0 data-expanded:opacity-100",
        className
      )}
      {...props}
    />
  )
}

function UpstreamToastTitle({
  className,
  ...props
}: ToastPrimitive.Title.Props) {
  return (
    <ToastPrimitive.Title
      data-slot="toast-title"
      className={cn("text-sm font-medium", className)}
      {...props}
    />
  )
}

function UpstreamToastDescription({
  className,
  ...props
}: ToastPrimitive.Description.Props) {
  return (
    <ToastPrimitive.Description
      data-slot="toast-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

function UpstreamToastAction({
  className,
  render = <Button variant="outline" size="sm" />,
  ...props
}: ToastPrimitive.Action.Props) {
  return (
    <ToastPrimitive.Action
      data-slot="toast-action"
      render={render}
      className={cn("shrink-0", className)}
      {...props}
    />
  )
}

function UpstreamToastClose({
  className,
  children,
  render = <Button variant="ghost" size="icon-sm" />,
  ...props
}: ToastPrimitive.Close.Props) {
  return (
    <ToastPrimitive.Close
      data-slot="toast-close"
      aria-label="Close toast"
      render={render}
      className={cn(
        "relative shrink-0 text-muted-foreground after:absolute after:-inset-2 after:content-[''] hover:text-foreground",
        className
      )}
      {...props}
    >
      {children ?? (
        <IconPlaceholder
          lucide="XIcon"
          tabler="IconX"
          hugeicons="Cancel01Icon"
          phosphor="XIcon"
          remixicon="RiCloseLine"
          aria-hidden="true"
        />
      )}
    </ToastPrimitive.Close>
  )
}

function UpstreamToastIcon({ type }: { type: string | undefined }) {
  let icon: React.ReactNode = null

  if (type === "success") {
    icon = (
      <IconPlaceholder
        lucide="CircleCheckIcon"
        tabler="IconCircleCheck"
        hugeicons="CheckmarkCircle02Icon"
        phosphor="CheckCircleIcon"
        remixicon="RiCheckboxCircleLine"
        aria-hidden="true"
      />
    )
  }

  if (type === "info") {
    icon = (
      <IconPlaceholder
        lucide="InfoIcon"
        tabler="IconInfoCircle"
        hugeicons="InformationCircleIcon"
        phosphor="InfoIcon"
        remixicon="RiInformationLine"
        aria-hidden="true"
      />
    )
  }

  if (type === "warning") {
    icon = (
      <IconPlaceholder
        lucide="TriangleAlertIcon"
        tabler="IconAlertTriangle"
        hugeicons="Alert02Icon"
        phosphor="WarningIcon"
        remixicon="RiErrorWarningLine"
        aria-hidden="true"
      />
    )
  }

  if (type === "error") {
    icon = (
      <IconPlaceholder
        lucide="OctagonXIcon"
        tabler="IconAlertOctagon"
        hugeicons="MultiplicationSignCircleIcon"
        phosphor="XCircleIcon"
        remixicon="RiCloseCircleLine"
        className="text-destructive"
        aria-hidden="true"
      />
    )
  }

  if (type === "loading") {
    icon = (
      <IconPlaceholder
        lucide="Loader2Icon"
        tabler="IconLoader"
        hugeicons="Loading03Icon"
        phosphor="SpinnerIcon"
        remixicon="RiLoaderLine"
        className="animate-spin"
        aria-hidden="true"
      />
    )
  }

  if (!icon) {
    return null
  }

  return (
    <span
      data-slot="toast-icon"
      className="shrink-0 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4"
    >
      {icon}
    </span>
  )
}

function UpstreamToastList() {
  const { toasts } = ToastPrimitive.useToastManager()

  return toasts.map((toastItem) => (
    <UpstreamToast key={toastItem.id} toast={toastItem}>
      <UpstreamToastContent>
        <UpstreamToastIcon type={toastItem.type} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <UpstreamToastTitle />
          <UpstreamToastDescription />
        </div>
        <UpstreamToastAction />
        <UpstreamToastClose />
      </UpstreamToastContent>
    </UpstreamToast>
  ))
}

function UpstreamToaster({
  children,
  toastManager = toast,
  ...props
}: ToastPrimitive.Provider.Props) {
  return (
    <UpstreamToastProvider toastManager={toastManager} {...props}>
      {children}
      <UpstreamToastPortal>
        <UpstreamToastViewport>
          <UpstreamToastList />
        </UpstreamToastViewport>
      </UpstreamToastPortal>
    </UpstreamToastProvider>
  )
}
// end upstream-replica

function StoryToaster(props: React.ComponentProps<typeof Toaster>) {
  const [manager] = useState(() => createToastManager())
  return <Toaster toastManager={manager} timeout={0} {...props} />
}

function Publish({
  children,
  options,
}: {
  children: React.ReactNode
  options: Options
}) {
  const manager = useToastManager()
  return <Button onClick={() => manager.add(options)}>{children}</Button>
}

/** Ends a story with no open toast, so axe does not read one mid-transition. */
async function closeAll(canvas: HTMLElement) {
  for (const button of within(canvas).queryAllByRole("button", {
    name: "Close all",
  })) {
    await userEvent.click(button)
  }
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
}

function CloseAll() {
  const manager = useToastManager()
  return (
    <Button variant="outline" onClick={() => manager.close()}>
      Close all
    </Button>
  )
}

export const Keyboard: Story = {
  render: () => (
    <StoryToaster closeLabel="ปิด" notificationsLabel="การแจ้งเตือน">
      <Publish
        options={{
          title: "บันทึกสำเร็จ",
          description: "แก้ไขแล้ว",
          type: "success",
        }}
      >
        Save changes
      </Publish>
    </StoryToaster>
  ),
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Save changes" })
    await userEvent.tab()
    await userEvent.keyboard("{Enter}")
    const region = await screen.findByRole("region", { name: "การแจ้งเตือน" })
    const message = within(region).getByRole("dialog", { name: "บันทึกสำเร็จ" })
    await expect(message).toHaveAccessibleDescription("แก้ไขแล้ว")
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{F6}")
    await expect(region).toHaveFocus()
    const close = within(message).getByRole("button", { name: "ปิด" })
    await userEvent.tab()
    await userEvent.tab()
    await expect(close).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await waitFor(() => expect(message).not.toBeInTheDocument())
    await expect(trigger).toHaveFocus()
  }),
}

function PendingAction() {
  const manager = useToastManager()
  return (
    <Button
      onClick={() => {
        const id = manager.add({
          title: "Preparing export",
          type: "loading",
          actionProps: {
            children: "Cancel export",
            onClick: () =>
              manager.update(id, {
                title: "Export canceled",
                type: "info",
                actionProps: undefined,
              }),
          },
        })
      }}
    >
      Export
    </Button>
  )
}

export const UpdateWithAction: Story = {
  render: () => (
    <StoryToaster>
      <PendingAction />
      <CloseAll />
    </StoryToaster>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Export" }))
    const pending = await screen.findByRole("dialog", {
      name: "Preparing export",
    })
    await expect(pending).toHaveAttribute("data-type", "loading")
    await userEvent.click(
      within(pending).getByRole("button", { name: "Cancel export" })
    )
    const completed = await screen.findByRole("dialog", {
      name: "Export canceled",
    })
    await expect(completed).toBe(pending)
    await expect(completed).toHaveAttribute("data-type", "info")
    await expect(
      within(completed).queryByRole("button", { name: "Cancel export" })
    ).toBeNull()
    await closeAll(canvasElement)
  }),
}

export const AutoDismiss: Story = {
  render: () => (
    <StoryToaster timeout={350} toastLabel="Update">
      <Publish options={{ description: "Search index refreshed" }}>
        Refresh
      </Publish>
    </StoryToaster>
  ),
  play: referencePlay(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Refresh" }))
    const message = await screen.findByRole("dialog", { name: "Update" })
    await expect(message).toHaveAccessibleDescription("Search index refreshed")
    await waitFor(() => expect(message).not.toBeInTheDocument())
  }),
}

const types = ["success", "info", "warning", "error", "loading", "billing"]

export const Types: Story = {
  render: () => (
    <StoryToaster>
      <div className="flex flex-wrap gap-2">
        {types.map((type) => (
          <Publish key={type} options={{ title: `${type} message`, type }}>
            {type}
          </Publish>
        ))}
        <CloseAll />
      </div>
    </StoryToaster>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    for (const type of types) {
      await userEvent.click(canvas.getByRole("button", { name: type }))
      const message = await screen.findByRole("dialog", {
        name: `${type} message`,
      })
      await expect(message).toHaveAttribute("data-slot", "toast")
      await expect(message).toHaveAttribute("data-type", type)
      const icon = message.querySelector("[data-slot=toast-icon]")
      if (type === "billing") {
        // A type of your own has no icon.
        await expect(icon).toBeNull()
      } else {
        await expect(icon!.querySelector("svg")).toHaveAttribute(
          "aria-hidden",
          "true"
        )
      }
      // No description, so the toast isn't described by an empty element.
      await expect(
        message.querySelector("[data-slot=toast-description]")
      ).toBeNull()
    }
    await closeAll(canvasElement)
  }),
}

export const DefaultManager: Story = {
  render: () => (
    <Toaster timeout={0}>
      <Button onClick={() => toast.add({ title: "Copied the link" })}>
        Copy link
      </Button>
    </Toaster>
  ),
  play: referencePlay(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Copy link" }))
    const region = await screen.findByRole("region", { name: "Notifications" })
    const message = await within(region).findByRole("dialog", {
      name: "Copied the link",
    })
    // `toast` works outside React, so close it the same way.
    toast.close()
    await waitFor(() => expect(message).not.toBeInTheDocument())
  }),
}

// Base UI renders no `ToastAction` without something to put in it, so a toast
// without `actionProps` has no empty button. Upstream's parts are rendered
// here to show it needs no fix of ours; the second toast proves the query
// finds an action when there is one.
function ActionsOnUpstream() {
  const [manager] = useState(() => createToastManager())
  return (
    <UpstreamToaster toastManager={manager} timeout={0}>
      <Publish options={{ title: "Saved" }}>Plain</Publish>
      <Publish
        options={{ title: "Deleted", actionProps: { children: "Undo" } }}
      >
        With action
      </Publish>
      <CloseAll />
    </UpstreamToaster>
  )
}

export const NoEmptyAction: Story = {
  render: () => <ActionsOnUpstream />,
  play: referencePlay(async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Plain" }))
    const plain = await screen.findByRole("dialog", { name: "Saved" })
    await expect(
      plain.querySelector("[data-slot=toast-action]")
    ).not.toBeInTheDocument()
    await expect(plain.querySelectorAll("button")).toHaveLength(1)
    await userEvent.click(canvas.getByRole("button", { name: "With action" }))
    const acting = await screen.findByRole("dialog", { name: "Deleted" })
    await expect(
      acting.querySelector("[data-slot=toast-action]")
    ).toHaveTextContent("Undo")
    await closeAll(canvasElement)
  }),
}

// Without our props the names are upstream's and Base UI's, and a toast with
// no title stays without a name.
export const Labels: Story = {
  render: () => (
    <StoryToaster>
      <Publish options={{ description: "Index refreshed" }}>Untitled</Publish>
      <CloseAll />
    </StoryToaster>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Untitled" }))
    const region = await screen.findByRole("region", { name: "Notifications" })
    const message = within(region).getByRole("dialog")
    await expect(message).not.toHaveAttribute("aria-labelledby")
    await expect(
      message.querySelector("[data-slot=toast-title]")
    ).not.toBeInTheDocument()
    await expect(
      message.querySelector("[data-slot=toast-close]")
    ).toHaveAttribute("aria-label", "Close toast")
    await closeAll(canvasElement)
  }),
}

// `toastLabel` only fills an empty title: a caller's title is kept, and stays
// visible.
export const ToastLabelKeepsTitle: Story = {
  render: () => (
    <StoryToaster toastLabel="Update">
      <Publish options={{ title: "Report ready" }}>Titled</Publish>
      <Publish options={{ title: 0, description: "errors left" }}>Zero</Publish>
      <Publish options={{ title: "", description: "Blank title" }}>
        Empty
      </Publish>
      <Publish options={{ title: false, description: "No title" }}>
        False
      </Publish>
      <CloseAll />
    </StoryToaster>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Titled" }))
    const titled = await screen.findByRole("dialog", { name: "Report ready" })
    await expect(within(titled).getByRole("heading")).not.toHaveClass("sr-only")
    await userEvent.click(canvas.getByRole("button", { name: "Zero" }))
    const zero = await screen.findByRole("dialog", { name: "0" })
    await expect(within(zero).getByRole("heading")).not.toHaveClass("sr-only")
    await userEvent.click(canvas.getByRole("button", { name: "Empty" }))
    const empty = await screen.findByRole("dialog", { name: "Update" })
    await expect(within(empty).getByRole("heading")).toHaveClass("sr-only")
    await userEvent.click(canvas.getByRole("button", { name: "False" }))
    await waitFor(() =>
      expect(screen.getAllByRole("dialog", { name: "Update" })).toHaveLength(2)
    )
    await closeAll(canvasElement)
  }),
}

// Spread, because `aria-label={undefined}` would remove the name.
const own = (label?: string) => label && { "aria-label": label }

function ComposedList({ label }: { label?: string }) {
  const { toasts } = useToastManager()
  return toasts.map((item) => (
    <Toast key={item.id} toast={item}>
      <ToastContent>
        <ToastTitle />
        <ToastClose closeLabel="Hide" {...own(label)} />
      </ToastContent>
    </Toast>
  ))
}

function Composed() {
  const [manager] = useState(() => createToastManager())
  return (
    <ToastProvider toastManager={manager} timeout={0}>
      <Publish options={{ title: "Composed" }}>Open</Publish>
      <CloseAll />
      <ToastViewport notificationsLabel="Alerts">
        <ComposedList />
      </ToastViewport>
    </ToastProvider>
  )
}

export const PartLabels: Story = {
  render: () => <Composed />,
  play: referencePlay(async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Open" }))
    const region = await screen.findByRole("region", { name: "Alerts" })
    await expect(
      region.querySelector("[data-slot=toast-close]")
    ).toHaveAttribute("aria-label", "Hide")
    await closeAll(canvasElement)
  }),
}

function OwnNames() {
  const [manager] = useState(() => createToastManager())
  return (
    <ToastProvider toastManager={manager} timeout={0}>
      <Publish options={{ title: "Composed" }}>Open</Publish>
      <CloseAll />
      <ToastViewport notificationsLabel="Alerts" aria-label="My region">
        <ComposedList label="My close" />
      </ToastViewport>
    </ToastProvider>
  )
}

// A caller's `aria-label` wins over the label props, as over upstream's text.
export const AriaLabelWins: Story = {
  render: () => <OwnNames />,
  play: referencePlay(async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Open" }))
    const region = await screen.findByRole("region", { name: "My region" })
    await expect(
      region.querySelector("[data-slot=toast-close]")
    ).toHaveAttribute("aria-label", "My close")
    await closeAll(canvasElement)
  }),
}

const matrix: Options[] = [
  ...types.map((type) => ({
    id: type,
    type,
    title: `${type} message`,
    description: "Saved to your account.",
  })),
  { id: "untitled", description: "A toast without a title." },
  {
    id: "action",
    title: "Message archived",
    actionProps: { children: "Undo" },
  },
]

function AddMatrix() {
  const { add } = useToastManager()
  useEffect(() => {
    for (const options of matrix) add(options)
  }, [add])
  return null
}

async function toastsSettled(count: number) {
  const viewport = await screen.findByRole("region")
  await waitFor(() =>
    expect(viewport.querySelectorAll("[data-slot=toast]")).toHaveLength(count)
  )
  await waitFor(() =>
    expect(
      viewport
        .getAnimations({ subtree: true })
        .filter((animation) => animation instanceof CSSTransition)
    ).toHaveLength(0)
  )
}

export const Matrix: Story = {
  render: () => (
    <StoryToaster
      limit={matrix.length}
      closeLabel="Dismiss"
      notificationsLabel="Messages"
      toastLabel="Update"
    >
      <AddMatrix />
    </StoryToaster>
  ),
  // Not a check of behaviour: axe must not read a toast while it fades in.
  play: () => toastsSettled(matrix.length),
}
export const MatrixDark = inDark(Matrix)

const compared: Options[] = [
  { title: "Event created", description: "Sunday, December 3 at 9:00 AM" },
  { type: "success", title: "Saved", actionProps: { children: "Undo" } },
  { type: "error", title: "Could not save", description: "Try again." },
]

function OursAndUpstream() {
  const [upstream, setUpstream] = useState(false)
  const [manager] = useState(() => createToastManager())
  const Root = upstream ? UpstreamToaster : Toaster
  return (
    <>
      <Button onClick={() => setUpstream(true)}>Show upstream</Button>
      <Root
        key={String(upstream)}
        toastManager={manager}
        timeout={0}
        limit={compared.length}
      >
        <Button onClick={() => compared.forEach((item) => manager.add(item))}>
          Add
        </Button>
        <CloseAll />
      </Root>
    </>
  )
}

const attributeNames = (root: HTMLElement) =>
  [root, ...root.querySelectorAll("*")].map(
    (part) => new Set(part.getAttributeNames())
  )

// Runs in every style. Without a prop of ours, the open toasts render as
// upstream's: the same parts, attributes, computed style and boxes.
export const ToastMatchesUpstream: Story = {
  render: () => <OursAndUpstream />,
  play: async ({ canvas, canvasElement }) => {
    const read = async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Add" }))
      await toastsSettled(compared.length)
      const viewport = screen.getByRole("region", { name: "Notifications" })
      const result = {
        names: attributeNames(viewport),
        style: snapshot(viewport),
      }
      await closeAll(canvasElement)
      return result
    }
    const ours = await read()
    await userEvent.click(canvas.getByRole("button", { name: "Show upstream" }))
    const theirs = await read()
    await expect(ours.names).toEqual(theirs.names)
    await expectSameSnapshot(ours.style, theirs.style)
  },
}
