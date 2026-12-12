import { Select as SelectPrimitive } from "@base-ui/react/select"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Field, FieldLabel } from "@athene-x/ui/components/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@athene-x/ui/components/select"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
  wait,
} from "../internal/story"

const meta = {
  title: "Components/Select",
  component: Select,
} satisfies Meta<typeof Select>

export default meta
type Story = StoryObj<typeof meta>

const statuses = { active: "Active", paused: "Paused", closed: "Closed" }

export const KeyboardAndForm: Story = {
  render: () => (
    <form aria-label="Customer search" className="w-48">
      <Select items={statuses} defaultValue="active" name="status" required>
        <SelectTrigger aria-label="Status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Current</SelectLabel>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="paused" disabled>
              Paused
            </SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectGroup>
            <SelectLabel>Archived</SelectLabel>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </form>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "Status" })
    const form = canvas.getByRole<HTMLFormElement>("form")
    await expect(trigger).toHaveTextContent("Active")
    await expect(trigger).toHaveAttribute("aria-required", "true")
    // nova: cn-select-trigger is h-8.
    await expect(getComputedStyle(trigger).height).toBe("32px")
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}")
    const list = await screen.findByRole("listbox")
    await waitFor(() =>
      expect(
        within(list).getByRole("group", { name: "Archived" })
      ).toBeVisible()
    )
    await expect(
      within(list).getByRole("option", { name: "Paused" })
    ).toHaveAttribute("aria-disabled", "true")
    await userEvent.keyboard("c{Enter}")
    await waitFor(() => expect(trigger).toHaveFocus())
    await expect(trigger).toHaveTextContent("Closed")
    await expect(new FormData(form).get("status")).toBe("closed")
    await userEvent.keyboard("{ArrowDown}")
    await expect(
      await screen.findByRole("option", { name: "Closed" })
    ).toHaveAttribute("aria-selected", "true")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
    await expect(trigger).toHaveFocus()
  }),
}

// `sm` is upstream's (h-7 in nova); `lg` is ours, as high as a Button of size
// `lg` (h-9). `emptyLabel` shows one disabled option when there are none.
export const CompactAndUnavailable: Story = {
  render: () => (
    <div className="flex w-36 flex-col gap-2">
      <Select items={statuses} defaultValue="active" disabled>
        <SelectTrigger size="sm" aria-label="Unavailable">
          <SelectValue />
        </SelectTrigger>
      </Select>
      <Select items={statuses} defaultValue="active">
        <SelectTrigger size="lg" aria-label="Empty">
          <SelectValue />
        </SelectTrigger>
        <SelectContent emptyLabel="ไม่มีตัวเลือก" />
      </Select>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const unavailable = canvas.getByRole("combobox", { name: "Unavailable" })
    await expect(unavailable).toBeDisabled()
    await expect(getComputedStyle(unavailable).height).toBe("28px")
    const empty = canvas.getByRole("combobox", { name: "Empty" })
    await expect(empty).toHaveAttribute("data-size", "lg")
    await expect(getComputedStyle(empty).height).toBe("36px")
    await userEvent.tab()
    await expect(empty).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    const option = await screen.findByRole("option", { name: "ไม่มีตัวเลือก" })
    await expect(option).toHaveAttribute("aria-disabled", "true")
    await expect(option).toHaveAttribute("data-slot", "select-empty")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  }),
}

const workspaces = Array.from({ length: 30 }, (_, index) => ({
  value: String(index + 1),
  label: `Workspace ${index + 1}`,
}))
const lastWorkspace = "LongWorkspaceNameWithoutWordBreaks"
workspaces[29]!.label = lastWorkspace

export const MultipleAndScrollable: Story = {
  render: () => (
    <div className="w-36">
      <Select items={workspaces} multiple defaultValue={["1"]}>
        <SelectTrigger aria-label="Workspaces">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-48 w-36">
          {workspaces.map(({ label, value }) => (
            <SelectItem value={value} key={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "Workspaces" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}")
    const list = await screen.findByRole("listbox")
    await expect(list).toHaveAttribute("aria-multiselectable", "true")
    await expect(
      within(list).getByRole("option", { name: /^Workspace 1$/ })
    ).toHaveAttribute("aria-selected", "true")
    await waitFor(() =>
      expect(
        within(list).getByRole("option", { name: /^Workspace 1$/ })
      ).toHaveFocus()
    )
    await userEvent.keyboard("{End}")
    const last = within(list).getByRole("option", { name: lastWorkspace })
    await expect(last).toHaveAttribute("data-highlighted")
    await userEvent.keyboard("{Enter}")
    await expect(last).toHaveAttribute("aria-selected", "true")
    // The popup is capped by `max-h-48` and scrolls (upstream's
    // `overflow-y-auto`) to the highlighted option.
    const popup = list.closest<HTMLElement>('[data-slot="select-content"]')!
    await expect(popup.scrollHeight).toBeGreaterThan(popup.clientHeight)
    await waitFor(() => expect(popup.scrollTop).toBeGreaterThan(0))
    await expect(trigger).toHaveTextContent(lastWorkspace)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  }),
}

const valueChange = fn()

export const ControlledAndInvalid: Story = {
  beforeEach: () => valueChange.mockClear(),
  render: function Example() {
    const [status, setStatus] = React.useState<string | null>("active")
    return (
      <div className="grid w-48 gap-2">
        <Select
          items={statuses}
          value={status}
          onValueChange={(next) => {
            valueChange(next)
            setStatus(next)
          }}
        >
          <SelectTrigger
            aria-label="Status"
            aria-invalid={status === "closed" || undefined}
          >
            <SelectValue placeholder="No status" />
          </SelectTrigger>
          <SelectContent listLabel="Statuses">
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => setStatus(null)}>
          Clear status
        </Button>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "Status" })
    await expect(trigger).toHaveAttribute("data-slot", "select-trigger")
    await expect(trigger).toHaveAttribute("data-size", "default")
    await expect(trigger).toHaveTextContent("Active")
    const validBorder = getComputedStyle(trigger).borderTopColor

    await userEvent.click(trigger)
    const list = await screen.findByRole("listbox", { name: "Statuses" })
    const closed = within(list).getByRole("option", { name: "Closed" })
    await expect(closed).toHaveAttribute("data-slot", "select-item")
    await userEvent.click(closed)
    await expect(valueChange).toHaveBeenCalledOnce()
    await expect(valueChange).toHaveBeenLastCalledWith("closed")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
    await expect(trigger).toHaveTextContent("Closed")
    await expect(trigger).toBeInvalid()
    await userEvent.click(canvas.getByRole("button", { name: "Clear status" }))
    await waitFor(() =>
      expect(getComputedStyle(trigger).borderTopColor).toBe(validBorder)
    )

    // Clearing from outside shows the placeholder without calling back.
    await expect(trigger).toHaveTextContent("No status")
    await expect(trigger).not.toHaveAttribute("aria-invalid")
    await expect(
      trigger.querySelector('[data-slot="select-value"]')
    ).toHaveAttribute("data-placeholder")
    await expect(valueChange).toHaveBeenCalledOnce()
  }),
}

// `emptyLabel` shows only when there are no children: it is no default text
// and it never replaces options. `listLabel` is the list's `aria-label`.
export const EmptyAndListLabel: Story = {
  render: () => (
    <div className="grid w-48 gap-2">
      <Select items={statuses} defaultValue="active">
        <SelectTrigger aria-label="Empty">
          <SelectValue />
        </SelectTrigger>
        <SelectContent emptyLabel="Nothing here" listLabel="Choices" />
      </Select>
      <Select items={statuses} defaultValue="active">
        <SelectTrigger aria-label="Filled">
          <SelectValue />
        </SelectTrigger>
        <SelectContent emptyLabel="Nothing here">
          <SelectItem value="active">Active</SelectItem>
        </SelectContent>
      </Select>
      <Select items={statuses} defaultValue="active">
        <SelectTrigger aria-label="Blank label">
          <SelectValue />
        </SelectTrigger>
        <SelectContent emptyLabel="" />
      </Select>
      <Select items={statuses} defaultValue="active">
        <SelectTrigger aria-label="No label">
          <SelectValue />
        </SelectTrigger>
        <SelectContent />
      </Select>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "Empty" }))
    const list = await screen.findByRole("listbox", { name: "Choices" })
    await expect(within(list).getAllByRole("option")).toHaveLength(1)
    await expect(
      within(list).getByRole("option", { name: "Nothing here" })
    ).toHaveAttribute("aria-disabled", "true")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())

    await userEvent.click(canvas.getByRole("combobox", { name: "Filled" }))
    const filled = await screen.findByRole("listbox")
    await expect(filled).not.toHaveAttribute("aria-label")
    await expect(
      within(filled).queryByText("Nothing here")
    ).not.toBeInTheDocument()
    await expect(within(filled).getAllByRole("option")).toHaveLength(1)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())

    // An empty emptyLabel renders nothing, like no emptyLabel.
    await userEvent.click(canvas.getByRole("combobox", { name: "Blank label" }))
    await wait(100)
    await expect(screen.queryByRole("option")).toBeNull()
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())

    // Without emptyLabel an empty list is upstream's: no option at all.
    await userEvent.click(canvas.getByRole("combobox", { name: "No label" }))
    await wait(100)
    await expect(screen.queryByRole("option")).toBeNull()
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  }),
}

// `container` is Portal's: the popup is inside it. `collisionPadding` is the
// Positioner's: a large padding makes a popup that would fit above flip.
export const ContainerAndCollisionPadding: Story = {
  render: function Example() {
    const target = React.useRef<HTMLDivElement>(null)
    return (
      <div className="grid w-48 gap-2">
        <Select items={statuses} defaultValue="active">
          <SelectTrigger aria-label="Plain" className="mt-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent side="top" alignItemWithTrigger={false}>
            <SelectItem value="active">Active</SelectItem>
          </SelectContent>
        </Select>
        <Select items={statuses} defaultValue="active">
          <SelectTrigger aria-label="Padded">
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            side="top"
            alignItemWithTrigger={false}
            collisionPadding={400}
          >
            <SelectItem value="active">Active</SelectItem>
          </SelectContent>
        </Select>
        <div data-testid="portal-target" ref={target} />
        <Select items={statuses} defaultValue="active">
          <SelectTrigger aria-label="Contained">
            <SelectValue />
          </SelectTrigger>
          <SelectContent container={target}>
            <SelectItem value="active">Active</SelectItem>
          </SelectContent>
        </Select>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const expectSide = async (name: string, side: string) => {
      await userEvent.click(canvas.getByRole("combobox", { name }))
      const list = await screen.findByRole("listbox")
      const popup = list.closest<HTMLElement>('[data-slot="select-content"]')!
      // The positioner settles on a side after the first frame.
      await waitFor(() => expect(popup).toHaveAttribute("data-side", side))
      await userEvent.keyboard("{Escape}")
      await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
    }
    await expectSide("Plain", "top")
    await expectSide("Padded", "bottom")

    await userEvent.click(canvas.getByRole("combobox", { name: "Contained" }))
    const list = await screen.findByRole("listbox")
    await expect(canvas.getByTestId("portal-target").contains(list)).toBe(true)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  }),
}

// A plain Field is shadcn's div. With `name`, Base UI's Field connects its
// label to the Select, as it does for any Base UI control.
export const InField: Story = {
  render: () => (
    <Field name="status" className="w-56">
      <FieldLabel>Status</FieldLabel>
      <Select items={statuses} defaultValue="active">
        <SelectTrigger size="lg">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="active">Active</SelectItem>
        </SelectContent>
      </Select>
    </Field>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(
      canvas.getByRole("combobox", { name: "Status" })
    ).toHaveAttribute("data-size", "lg")
  }),
}

// Upstream's select, copied from its select.tsx (scripts/replicas.test.ts
// keeps the copy equal), to compare with.
// upstream-replica: select Select SelectGroup SelectValue SelectTrigger SelectContent SelectLabel SelectItem SelectSeparator SelectScrollUpButton SelectScrollDownButton
const UpstreamSelect = SelectPrimitive.Root

function UpstreamSelectGroup({
  className,
  ...props
}: SelectPrimitive.Group.Props) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("cn-select-group", className)}
      {...props}
    />
  )
}

function UpstreamSelectValue({
  className,
  ...props
}: SelectPrimitive.Value.Props) {
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      className={cn("cn-select-value", className)}
      {...props}
    />
  )
}

function UpstreamSelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: SelectPrimitive.Trigger.Props & {
  size?: "sm" | "default"
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "cn-select-trigger flex w-fit items-center justify-between whitespace-nowrap outline-none disabled:cursor-not-allowed disabled:opacity-50 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon
        render={
          <IconPlaceholder
            lucide="ChevronDownIcon"
            tabler="IconSelector"
            hugeicons="UnfoldMoreIcon"
            phosphor="CaretDownIcon"
            remixicon="RiArrowDownSLine"
            className="cn-select-trigger-icon pointer-events-none"
          />
        }
      />
    </SelectPrimitive.Trigger>
  )
}

function UpstreamSelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  alignItemWithTrigger = true,
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<
    SelectPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "alignItemWithTrigger"
  >) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        className="isolate z-50"
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-align-trigger={alignItemWithTrigger}
          className={cn(
            "cn-select-content cn-select-content-logical cn-menu-target cn-menu-translucent relative isolate z-50 max-h-(--available-height) w-(--anchor-width) origin-(--transform-origin) overflow-x-hidden overflow-y-auto data-[align-trigger=true]:animate-none",
            className
          )}
          {...props}
        >
          <UpstreamSelectScrollUpButton />
          <SelectPrimitive.List>{children}</SelectPrimitive.List>
          <UpstreamSelectScrollDownButton />
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  )
}

function UpstreamSelectLabel({
  className,
  ...props
}: SelectPrimitive.GroupLabel.Props) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      className={cn("cn-select-label", className)}
      {...props}
    />
  )
}

function UpstreamSelectItem({
  className,
  children,
  ...props
}: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "cn-select-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      <SelectPrimitive.ItemText className="cn-select-item-text shrink-0 whitespace-nowrap">
        {children}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator
        render={<span className="cn-select-item-indicator" />}
      >
        <IconPlaceholder
          lucide="CheckIcon"
          tabler="IconCheck"
          hugeicons="Tick02Icon"
          phosphor="CheckIcon"
          remixicon="RiCheckLine"
          className="cn-select-item-indicator-icon pointer-events-none"
        />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}

function UpstreamSelectSeparator({
  className,
  ...props
}: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("cn-select-separator pointer-events-none", className)}
      {...props}
    />
  )
}

function UpstreamSelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpArrow>) {
  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-button"
      className={cn("cn-select-scroll-up-button top-0 w-full", className)}
      {...props}
    >
      <IconPlaceholder
        lucide="ChevronUpIcon"
        tabler="IconChevronUp"
        hugeicons="ArrowUp01Icon"
        phosphor="CaretUpIcon"
        remixicon="RiArrowUpSLine"
      />
    </SelectPrimitive.ScrollUpArrow>
  )
}

function UpstreamSelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownArrow>) {
  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-button"
      className={cn("cn-select-scroll-down-button bottom-0 w-full", className)}
      {...props}
    >
      <IconPlaceholder
        lucide="ChevronDownIcon"
        tabler="IconChevronDown"
        hugeicons="ArrowDown01Icon"
        phosphor="CaretDownIcon"
        remixicon="RiArrowDownSLine"
      />
    </SelectPrimitive.ScrollDownArrow>
  )
}
// end upstream-replica

function Choices({ upstream }: { upstream: boolean }) {
  const [Root, Trigger, Value, Content, Group, Label, Item, Separator] =
    upstream
      ? ([
          UpstreamSelect,
          UpstreamSelectTrigger,
          UpstreamSelectValue,
          UpstreamSelectContent,
          UpstreamSelectGroup,
          UpstreamSelectLabel,
          UpstreamSelectItem,
          UpstreamSelectSeparator,
        ] as const)
      : ([
          Select,
          SelectTrigger,
          SelectValue,
          SelectContent,
          SelectGroup,
          SelectLabel,
          SelectItem,
          SelectSeparator,
        ] as const)
  return (
    <Root items={statuses} defaultValue="active">
      <Trigger aria-label={upstream ? "upstream" : "ours"}>
        <Value />
      </Trigger>
      <Content>
        <Group>
          <Label>Current</Label>
          <Item value="active">Active</Item>
          <Item value="paused" disabled>
            Paused
          </Item>
        </Group>
        <Separator />
        <Item value="closed">Closed</Item>
      </Content>
    </Root>
  )
}

/** The attribute names and class of an element and the elements inside it. */
function structure(root: Element) {
  return [root, ...root.querySelectorAll("*")].map((element) => [
    element.tagName,
    element.getAttribute("class"),
    new Set(
      element
        .getAttributeNames()
        // The id differs; the animation attributes come and go.
        .filter(
          (name) => name !== "id" && !/^data-(open|starting|ending)/.test(name)
        )
    ),
  ])
}

const upstreamTriggerCases = [
  { name: "default", props: {} },
  { name: "sm", props: { size: "sm" } },
  { name: "disabled", props: { disabled: true } },
  { name: "invalid", props: { "aria-invalid": true } },
] as const

/**
 * Runs in every style. With upstream's props only, Select renders as
 * upstream's: the same triggers, and the same popup, positioner and list when
 * open, with the same classes and attributes and the same computed style.
 */
export const SelectMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamTriggerCases.map(({ name, props }, index) => (
        <div key={name} className="grid grid-cols-[10rem_10rem] gap-2">
          <div data-testid={`ours-${index}`} className="flex">
            <Select items={statuses} defaultValue="active">
              <SelectTrigger aria-label={`${name} ours`} {...props}>
                <SelectValue />
              </SelectTrigger>
            </Select>
          </div>
          <div data-testid={`upstream-${index}`} className="flex">
            <UpstreamSelect items={statuses} defaultValue="active">
              <UpstreamSelectTrigger aria-label={`${name} upstream`} {...props}>
                <UpstreamSelectValue />
              </UpstreamSelectTrigger>
            </UpstreamSelect>
          </div>
        </div>
      ))}
      <div className="grid grid-cols-[10rem_10rem] gap-2">
        <div data-testid="open-ours" className="flex">
          <Choices upstream={false} />
        </div>
        <div data-testid="open-upstream" className="flex">
          <Choices upstream />
        </div>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { name }] of upstreamTriggerCases.entries()) {
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      await expect(structure(ours), name).toEqual(structure(theirs))
      // Base UI's hidden form input sits at the page's origin, which differs
      // between the two columns; its class and attributes are in `structure`.
      const visible = (root: HTMLElement) =>
        snapshot(root).filter(({ tag }) => tag !== "INPUT")
      await expectSameSnapshot(visible(ours), visible(theirs))
    }

    // Open, one after the other: the popup, its positioner and the list.
    const opened = async (testId: string, label: string) => {
      await userEvent.click(canvas.getByRole("combobox", { name: label }))
      const list = await screen.findByRole("listbox")
      const popup = list.closest<HTMLElement>('[data-slot="select-content"]')!
      await Promise.allSettled(
        popup.getAnimations().map((animation) => animation.finished)
      )
      const found = {
        popup: structure(popup.parentElement!),
        side: popup.getAttribute("data-side"),
        trigger: structure(canvas.getByTestId(testId)),
      }
      await userEvent.keyboard("{Escape}")
      await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
      return found
    }
    const ours = await opened("open-ours", "ours")
    const theirs = await opened("open-upstream", "upstream")
    await expect(ours.popup).toEqual(theirs.popup)
    await expect(ours.side).toBe(theirs.side)
    await expect(ours.trigger).toEqual(theirs.trigger)
  },
}

/**
 * Runs in every style. `lg` is as high as the style's `Button size="lg"` and
 * `data-size` says `lg`; no size and `sm` are upstream's; the caller's height
 * wins over `lg`. SIZE_RULES reads the number in `h-N`; this story checks what
 * the browser computes.
 */
export const SelectSizeInEveryStyle: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      <Select items={statuses} defaultValue="active">
        <SelectTrigger aria-label="default" className="w-full">
          <SelectValue />
        </SelectTrigger>
      </Select>
      <UpstreamSelect items={statuses} defaultValue="active">
        <UpstreamSelectTrigger aria-label="upstream" className="w-full">
          <UpstreamSelectValue />
        </UpstreamSelectTrigger>
      </UpstreamSelect>
      <Select items={statuses} defaultValue="active">
        <SelectTrigger aria-label="sm" size="sm" className="w-full">
          <SelectValue />
        </SelectTrigger>
      </Select>
      <div className="flex items-start gap-2">
        <Select items={statuses} defaultValue="active">
          <SelectTrigger aria-label="lg" size="lg">
            <SelectValue />
          </SelectTrigger>
        </Select>
        <Button size="lg">Save</Button>
      </div>
      <Select items={statuses} defaultValue="active">
        <SelectTrigger aria-label="caller" size="lg" className="h-12 w-full">
          <SelectValue />
        </SelectTrigger>
      </Select>
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = (name: string) => canvas.getByRole("combobox", { name })
    const height = (name: string) =>
      trigger(name).getBoundingClientRect().height

    await expect(height("lg")).toBe(
      canvas.getByRole("button", { name: "Save" }).getBoundingClientRect()
        .height
    )
    await expect(trigger("lg")).toHaveAttribute("data-size", "lg")
    await expect(height("lg")).toBeGreaterThan(height("default"))
    await expect(height("default")).toBe(height("upstream"))
    await expect(trigger("default")).toHaveAttribute("data-size", "default")
    await expect(height("sm")).toBeLessThan(height("default"))
    await expect(height("caller")).toBe(48)
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-56 gap-2">
      {(["sm", "default", "lg"] as const).map((size) => (
        <React.Fragment key={size}>
          <Select items={statuses} defaultValue="active">
            <SelectTrigger size={size} aria-label={`${size} empty`}>
              <SelectValue />
            </SelectTrigger>
          </Select>
          <Select items={statuses} defaultValue="active">
            <SelectTrigger size={size} aria-label={`${size} value`}>
              <SelectValue />
            </SelectTrigger>
          </Select>
          <Select items={statuses} defaultValue="active">
            <SelectTrigger
              size={size}
              aria-label={`${size} invalid`}
              aria-invalid
            >
              <SelectValue />
            </SelectTrigger>
          </Select>
          <Select items={statuses} defaultValue="active" disabled>
            <SelectTrigger size={size} aria-label={`${size} disabled`}>
              <SelectValue />
            </SelectTrigger>
          </Select>
        </React.Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// The empty option, open, as it looks in every style.
export const EmptyOpen: Story = {
  render: () => (
    <div className="h-40 w-56">
      <Select items={statuses} defaultValue="active" defaultOpen>
        <SelectTrigger aria-label="Empty">
          <SelectValue />
        </SelectTrigger>
        <SelectContent emptyLabel="No options found" listLabel="Choices" />
      </Select>
    </div>
  ),
  // Runs in every style: axe checks the page after this, so the open popup
  // and its option must be there first.
  play: async () => {
    const list = await screen.findByRole("listbox", { name: "Choices" })
    await expect(list).toBeVisible()
    const option = within(list).getByRole("option", {
      name: "No options found",
    })
    await expect(option).toBeVisible()
    await expect(option).toHaveAttribute("aria-disabled", "true")
    await expect(option).toHaveAttribute("data-slot", "select-empty")
  },
}

export const EmptyOpenDark = inDark(EmptyOpen)
