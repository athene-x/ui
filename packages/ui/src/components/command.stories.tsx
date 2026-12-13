import type { Meta, StoryObj } from "@storybook/react-vite"
import { Command as CommandPrimitive } from "cmdk"
import { cn } from "cn"
import * as React from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandLoading,
  CommandShortcut,
} from "@athene-x/ui/components/command"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@athene-x/ui/components/dialog"
import {
  InputGroup,
  InputGroupAddon,
} from "@athene-x/ui/components/input-group"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectClosed,
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

// CommandSeparator is in no story here: upstream's role="separator" inside the
// listbox fails axe (aria-required-children). The example's recorded
// exception covers it.

const meta = {
  title: "Components/Command",
  component: Command,
} satisfies Meta<typeof Command>

export default meta
type Story = StoryObj<typeof meta>

export const Inline: Story = {
  render: function Example() {
    const [result, setResult] = React.useState("")
    return (
      <div className="grid w-56 gap-2">
        <Command spacing="sm" label="Search workspace actions">
          <CommandInput placeholder="Type a command" />
          <CommandList>
            <CommandEmpty emptyLabel="No commands found" />
            <CommandGroup heading="Workspace">
              <CommandItem
                value="Open dashboard"
                keywords={["home"]}
                onSelect={setResult}
              >
                Open dashboard <CommandShortcut>G D</CommandShortcut>
              </CommandItem>
              <CommandItem disabled>Export workspace</CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
        <output>{result}</output>
      </div>
    )
  },
  play: referencePlay<NonNullable<Story["play"]>>(async ({ canvas }) => {
    const input = canvas.getByRole("combobox", {
      name: "Search workspace actions",
    })
    const listbox = canvas.getByRole("listbox", { name: "Suggestions" })
    await expect(
      within(listbox).getByRole("option", { name: "Export workspace" })
    ).toHaveAttribute("aria-disabled", "true")
    await userEvent.type(input, "home")
    await expect(within(listbox).getAllByRole("option")).toHaveLength(1)
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("status")).toHaveTextContent("Open dashboard")
    await userEvent.clear(input)
    await userEvent.type(input, "zzzzzz")
    await expect(
      await canvas.findByRole("option", { name: "No commands found" })
    ).toBeVisible()
  }),
}

/**
 * The a11y fix: a listbox that holds only text fails axe, so the empty
 * message is a disabled option. Every style runs the axe check on it.
 */
export const EmptyMessage: Story = {
  render: () => (
    <div className="grid w-64 gap-4">
      <Command label="Children">
        <CommandInput />
        <CommandList>
          <CommandEmpty emptyLabel="Unused">Nothing matches</CommandEmpty>
        </CommandList>
      </Command>
      <Command label="Label">
        <CommandInput />
        <CommandList>
          <CommandEmpty emptyLabel="ไม่พบคำสั่ง" />
        </CommandList>
      </Command>
      <Command label="No text">
        <CommandInput />
        <CommandList>
          <CommandEmpty data-testid="textless" />
        </CommandList>
      </Command>
      <Command label="False child">
        <CommandInput />
        <CommandList>
          <CommandEmpty emptyLabel="No matches here">{false}</CommandEmpty>
        </CommandList>
      </Command>
    </div>
  ),
  play: async ({ canvas }) => {
    const empty = await canvas.findByRole("option", {
      name: "Nothing matches",
    })
    await expect(empty).toHaveAttribute("aria-disabled", "true")
    await expect(empty).toHaveAttribute("aria-selected", "false")
    await expect(canvas.getByRole("option", { name: "ไม่พบคำสั่ง" })).toBeVisible()
    await expect(canvas.queryByText("Unused")).toBeNull()
    // Upstream's element when there is nothing to name.
    await expect(canvas.getByTestId("textless")).toBeEmptyDOMElement()
    await expect(
      canvas.getByRole("option", { name: "No matches here" })
    ).toBeVisible()
    await expect(canvas.getAllByRole("option")).toHaveLength(3)
  },
}

/** Only text is wrapped: an action stays a button of its own. */
export const EmptyWithAnAction: Story = {
  render: () => (
    // Hidden from axe: a listbox without an option fails it
    // (aria-required-children), as upstream's does.
    <div hidden>
      <Command label="Actions">
        <CommandList>
          <CommandEmpty>
            Nothing matches. <button type="button">Create it</button>
          </CommandEmpty>
        </CommandList>
      </Command>
    </div>
  ),
  play: async ({ canvas }) => {
    const button = await canvas.findByText("Create it")
    await expect(button.closest("[aria-disabled], [role=option]")).toBeNull()
    // Upstream's DOM: the children sit directly in the empty element.
    await expect(button.parentElement).toHaveAttribute(
      "data-slot",
      "command-empty"
    )
  },
}

export const Loading: Story = {
  render: () => (
    <Command label="ค้นหาคำสั่ง">
      <CommandInput />
      <CommandList label="รายการคำสั่ง" aria-busy="true" />
      <CommandLoading loadingLabel="กำลังโหลดคำสั่ง" progress={40} />
    </Command>
  ),
  play: referencePlay<NonNullable<Story["play"]>>(async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "ค้นหาคำสั่ง" })
    await userEvent.type(input, "รายงาน")
    await expect(input).toHaveValue("รายงาน")
    const indicator = canvas.getByRole("progressbar", {
      name: "กำลังโหลดคำสั่ง",
    })
    await expect(indicator).toHaveAttribute("aria-valuenow", "40")
    await expect(indicator).toHaveTextContent("กำลังโหลดคำสั่ง")
    await expect(indicator).toHaveAttribute("data-slot", "command-loading")
  }),
}

/** The loading line looks like the empty message, and yields to a class. */
export const LoadingLooksLikeEmptyInEveryStyle: Story = {
  render: () => (
    <div className="w-64">
      <Command label="Commands">
        <CommandList>
          <CommandEmpty data-testid="empty">Nothing</CommandEmpty>
        </CommandList>
        <CommandLoading data-testid="default" />
        <CommandLoading data-testid="caller" className="py-1" />
      </Command>
    </div>
  ),
  play: async ({ canvas }) => {
    const read = (id: string) => {
      const style = getComputedStyle(canvas.getByTestId(id))
      return [style.paddingTop, style.textAlign, style.fontSize]
    }
    await expect(read("default")).toEqual(read("empty"))
    await expect(read("default")[0]).toBe("24px")
    await expect(read("caller")[0]).toBe("4px")
    await expect(canvas.getByTestId("default")).toHaveAccessibleName(
      "Loading commands"
    )
  },
}

const select = fn()

export const KeyboardNavigation: Story = {
  beforeEach: () => {
    select.mockClear()
  },
  render: () => (
    <Command label="Search actions" loop className="w-56">
      <CommandInput placeholder="Type a command" />
      <CommandList>
        <CommandItem value="copy" onSelect={select}>
          Copy link
        </CommandItem>
        <CommandItem value="archive" disabled onSelect={select}>
          Archive
        </CommandItem>
        <CommandItem value="delete" onSelect={select}>
          Delete
        </CommandItem>
      </CommandList>
    </Command>
  ),
  play: referencePlay<NonNullable<Story["play"]>>(async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "Search actions" })
    const option = (name: string) => canvas.getByRole("option", { name })
    await userEvent.click(input)
    await expect(option("Copy link")).toHaveAttribute("aria-selected", "true")
    // The disabled item is skipped.
    await userEvent.keyboard("{ArrowDown}")
    await expect(option("Delete")).toHaveAttribute("aria-selected", "true")
    await expect(input).toHaveAttribute(
      "aria-activedescendant",
      option("Delete").id
    )
    // `loop` wraps from the last item to the first.
    await userEvent.keyboard("{ArrowDown}")
    await expect(option("Copy link")).toHaveAttribute("aria-selected", "true")
    await userEvent.keyboard("{End}{Enter}")
    await expect(select).toHaveBeenCalledTimes(1)
    await expect(select).toHaveBeenLastCalledWith("delete")
    // The disabled item takes no pointer events.
    await expect(getComputedStyle(option("Archive")).pointerEvents).toBe("none")
    await userEvent.click(option("Copy link"))
    await expect(select).toHaveBeenLastCalledWith("copy")
  }),
}

export const ControlledDialog: Story = {
  render: function Example() {
    const [open, setOpen] = React.useState(false)
    const [picked, setPicked] = React.useState("")
    return (
      <div className="grid gap-2">
        <Button onClick={() => setOpen(true)}>Search pages</Button>
        <output>{picked}</output>
        <CommandDialog open={open} onOpenChange={setOpen}>
          <Command label="Search commands">
            <CommandInput placeholder="Search pages" />
            <CommandList>
              <CommandEmpty>Nothing matches</CommandEmpty>
              <CommandItem
                onSelect={(value) => {
                  setPicked(value)
                  setOpen(false)
                }}
              >
                Reports
              </CommandItem>
            </CommandList>
          </Command>
        </CommandDialog>
      </div>
    )
  },
  play: referencePlay<NonNullable<Story["play"]>>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Search pages" }))
    const popup = await screen.findByRole("dialog", { name: "Command Palette" })
    await expect(popup).toHaveAccessibleDescription(
      "Search for a command to run..."
    )
    await expect(within(popup).queryByRole("button")).toBeNull()
    const input = within(popup).getByRole("combobox", {
      name: "Search commands",
    })
    await waitFor(() => expect(input).toHaveFocus())
    await userEvent.type(input, "zzz")
    const empty = await within(popup).findByRole("option", {
      name: "Nothing matches",
    })
    await expect(empty).toHaveAttribute("aria-disabled", "true")
    await userEvent.clear(input)
    await userEvent.type(input, "rep{Enter}")
    await expectClosed()
    await expect(canvas.getByRole("status")).toHaveTextContent(/^reports$/i)
  }),
}

/** `trigger`, `width`, `closeLabel`, `initialFocus` and `finalFocus`. */
export const DialogProps: Story = {
  render: function Example() {
    const [open, setOpen] = React.useState(false)
    const [aimed, setAimed] = React.useState(false)
    const first = React.useRef<HTMLButtonElement>(null)
    const last = React.useRef<HTMLButtonElement>(null)
    return (
      <div className="flex gap-2">
        <Button onClick={() => setOpen(true)}>Open from outside</Button>
        <Button onClick={() => setAimed(true)}>Aim focus</Button>
        <Button ref={last}>Landing</Button>
        <CommandDialog
          open={open}
          onOpenChange={setOpen}
          trigger={<Button>Open palette</Button>}
          title="ไปที่หน้า"
          width="xl"
          showCloseButton
          closeLabel="ปิด"
          initialFocus={aimed ? first : undefined}
          finalFocus={aimed ? last : undefined}
        >
          <Command label="ค้นหาหน้า">
            <CommandInput />
            <CommandList>
              <CommandItem>รายงาน</CommandItem>
            </CommandList>
          </Command>
          <Button ref={first}>First stop</Button>
        </CommandDialog>
      </div>
    )
  },
  play: referencePlay<NonNullable<Story["play"]>>(async ({ canvas }) => {
    const button = (name: string) => canvas.getByRole("button", { name })
    const trigger = button("Open palette")
    const opened = async () => {
      const popup = await screen.findByRole("dialog", { name: "ไปที่หน้า" })
      await Promise.all(
        popup.getAnimations().map((animation) => animation.finished)
      )
      return popup
    }
    const close = async () => {
      await userEvent.keyboard("{Escape}")
      await expectClosed()
    }

    await userEvent.click(trigger)
    let popup = await opened()
    const input = within(popup).getByRole("combobox", { name: "ค้นหาหน้า" })
    await waitFor(() => expect(input).toHaveFocus())
    await expect(getComputedStyle(popup).maxWidth).toBe("896px")
    await expect(
      within(popup).getByRole("button", { name: "ปิด" })
    ).toBeVisible()
    await close()
    await waitFor(() => expect(trigger).toHaveFocus())

    // Opened by something else, focus still returns to the trigger.
    await userEvent.click(button("Open from outside"))
    await opened()
    await close()
    await waitFor(() => expect(trigger).toHaveFocus())

    // The caller's refs win.
    await userEvent.click(button("Aim focus"))
    await userEvent.click(trigger)
    popup = await opened()
    await waitFor(() =>
      expect(
        within(popup).getByRole("button", { name: "First stop" })
      ).toHaveFocus()
    )
    await close()
    await waitFor(() => expect(button("Landing")).toHaveFocus())
  }),
}

export const GroupClassName: Story = {
  render: () => (
    <Command label="Commands" className="w-64">
      <CommandInput groupClassName="mb-3" data-testid="input" />
      <CommandList>
        <CommandItem>Reports</CommandItem>
      </CommandList>
    </Command>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByTestId("input")
    const group = input.closest("[data-slot=input-group]")!
    await expect(getComputedStyle(group).marginBottom).toBe("12px")
    await expect(getComputedStyle(input).marginBottom).toBe("0px")
  },
}

function Sample({ spacing }: { spacing?: "default" | "sm" }) {
  return (
    <Command spacing={spacing} label="Commands">
      <CommandInput placeholder="Type a command" />
      <CommandList>
        <CommandGroup heading="Workspace">
          <CommandItem>
            Reports <CommandShortcut>G R</CommandShortcut>
          </CommandItem>
          <CommandItem disabled>Export</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  )
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-72 gap-4">
      <Sample />
      <Sample spacing="sm" />
      <Command label="Empty">
        <CommandInput groupClassName="mb-1" />
        <CommandList>
          <CommandEmpty emptyLabel="No commands found" />
        </CommandList>
      </Command>
      <Command label="Busy">
        <CommandList aria-busy="true" />
        <CommandLoading />
      </Command>
      <CommandDialog trigger={<Button variant="outline">Open</Button>}>
        <Sample />
      </CommandDialog>
    </div>
  ),
}

export const MatrixDark: Story = inDark(Matrix)

export const MatrixOpen: Story = {
  render: () => (
    <CommandDialog defaultOpen width="lg" showCloseButton closeLabel="ปิด">
      <Sample spacing="sm" />
    </CommandDialog>
  ),
  play: async () => {
    const popup = await screen.findByRole("dialog")
    await waitFor(() => expect(popup).toBeVisible())
  },
}

export const MatrixOpenDark: Story = inDark(MatrixOpen)

// upstream-replica: command Command CommandDialog CommandInput CommandList CommandEmpty CommandItem
function UpstreamCommand({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive>) {
  return (
    <CommandPrimitive
      data-slot="command"
      className={cn(
        "cn-command flex size-full flex-col overflow-hidden",
        className
      )}
      {...props}
    />
  )
}

function UpstreamCommandDialog({
  title = "Command Palette",
  description = "Search for a command to run...",
  children,
  className,
  showCloseButton = false,
  ...props
}: Omit<React.ComponentProps<typeof Dialog>, "children"> & {
  title?: string
  description?: string
  className?: string
  showCloseButton?: boolean
  children: React.ReactNode
}) {
  return (
    <Dialog {...props}>
      <DialogHeader className="sr-only">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogContent
        className={cn(
          "cn-command-dialog top-1/3 translate-y-0 overflow-hidden p-0",
          className
        )}
        showCloseButton={showCloseButton}
      >
        {children}
      </DialogContent>
    </Dialog>
  )
}

function UpstreamCommandInput({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div data-slot="command-input-wrapper" className="cn-command-input-wrapper">
      <InputGroup className="cn-command-input-group">
        <CommandPrimitive.Input
          data-slot="command-input"
          className={cn(
            "cn-command-input outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
          {...props}
        />
        <InputGroupAddon>
          <IconPlaceholder
            lucide="SearchIcon"
            tabler="IconSearch"
            hugeicons="SearchIcon"
            phosphor="MagnifyingGlassIcon"
            remixicon="RiSearchLine"
            className="cn-command-input-icon"
          />
        </InputGroupAddon>
      </InputGroup>
    </div>
  )
}

function UpstreamCommandList({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn(
        "cn-command-list overflow-x-hidden overflow-y-auto",
        className
      )}
      {...props}
    />
  )
}

function UpstreamCommandEmpty({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className={cn("cn-command-empty", className)}
      {...props}
    />
  )
}

function UpstreamCommandItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        "cn-command-item group/command-item data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      {children}
      <IconPlaceholder
        lucide="CheckIcon"
        tabler="IconCheck"
        hugeicons="Tick02Icon"
        phosphor="CheckIcon"
        remixicon="RiCheckLine"
        className="cn-command-item-indicator ml-auto opacity-0 group-has-data-[slot=command-shortcut]/command-item:hidden group-data-[checked=true]/command-item:opacity-100"
      />
    </CommandPrimitive.Item>
  )
}
// end upstream-replica

type Parts = {
  Command: typeof Command
  CommandDialog: typeof CommandDialog
  CommandInput: typeof CommandInput
  CommandList: typeof CommandList
  CommandEmpty: typeof CommandEmpty
  CommandItem: typeof CommandItem
}

const OURS: Parts = {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandItem,
}

const UPSTREAM: Parts = {
  Command: UpstreamCommand,
  CommandDialog: UpstreamCommandDialog,
  CommandInput: UpstreamCommandInput,
  CommandList: UpstreamCommandList,
  CommandEmpty: UpstreamCommandEmpty,
  CommandItem: UpstreamCommandItem,
}

/** Upstream props only. The empty message is left out: its DOM differs. */
function Palette({ parts }: { parts: Parts }) {
  return (
    <parts.Command label="Commands">
      <parts.CommandInput placeholder="Type a command" />
      <parts.CommandList>
        <parts.CommandEmpty>Nothing</parts.CommandEmpty>
        <CommandGroup heading="Workspace">
          <parts.CommandItem>
            Reports <CommandShortcut>G R</CommandShortcut>
          </parts.CommandItem>
          <parts.CommandItem disabled>Export</parts.CommandItem>
        </CommandGroup>
      </parts.CommandList>
    </parts.Command>
  )
}

// One copy at a time, in the same place: a part that is not rendered has its
// box at the page's corner, so copies side by side would differ by position.
export const CommandMatchesUpstream: Story = {
  render: function Example() {
    const [which, setWhich] = React.useState<"ours" | "upstream">("ours")
    return (
      <div className="grid w-72 gap-2">
        <Button onClick={() => setWhich("upstream")}>Upstream</Button>
        <div key={which} data-testid={which}>
          <Palette parts={which === "ours" ? OURS : UPSTREAM} />
        </div>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const measure = async (id: string) => {
      const root = await canvas.findByTestId(id)
      // cmdk sets the list height after it has measured.
      await waitFor(() =>
        expect(root.querySelector("[cmdk-list]")).toHaveAttribute("style")
      )
      return {
        names: [...root.querySelectorAll("*")].map(
          (part) => new Set(part.getAttributeNames())
        ),
        style: snapshot(root),
      }
    }
    const ours = await measure("ours")
    await userEvent.click(canvas.getByRole("button", { name: "Upstream" }))
    const upstream = await measure("upstream")
    await expect(ours.names).toEqual(upstream.names)
    await expectSameSnapshot(ours.style, upstream.style)
  },
}

export const CommandDialogMatchesUpstream: Story = {
  render: function Example() {
    const [which, setWhich] = React.useState<"ours" | "upstream">()
    const parts = which === "upstream" ? UPSTREAM : OURS
    return (
      <div className="flex gap-2">
        <Button onClick={() => setWhich("ours")}>Ours</Button>
        <Button onClick={() => setWhich("upstream")}>Upstream</Button>
        {which && (
          <parts.CommandDialog
            key={which}
            open
            onOpenChange={() => setWhich(undefined)}
          >
            <Palette parts={parts} />
          </parts.CommandDialog>
        )}
      </div>
    )
  },
  play: async ({ canvas }) => {
    const open = async (name: string) => {
      await userEvent.click(canvas.getByRole("button", { name }))
      const popup = await screen.findByRole("dialog")
      await Promise.all(
        popup
          .getAnimations({ subtree: true })
          .map((animation) => animation.finished)
      )
      await waitFor(() =>
        expect(popup.querySelector("[cmdk-list]")).toHaveAttribute("style")
      )
      const header = document.querySelector<HTMLElement>(
        "[data-slot=dialog-header]"
      )!
      const taken = {
        names: new Set(popup.getAttributeNames()),
        popup: snapshot(popup),
        header: snapshot(header),
      }
      await userEvent.keyboard("{Escape}")
      await expectClosed()
      return taken
    }
    const ours = await open("Ours")
    const upstream = await open("Upstream")
    await expect(ours.names).toEqual(upstream.names)
    await expectSameSnapshot(ours.popup, upstream.popup)
    await expectSameSnapshot(ours.header, upstream.header)
  },
}

/** The padding and height of each row of the command in `id`. */
function rows(root: HTMLElement) {
  return [...root.querySelectorAll("[data-slot=command-item]")].map((row) => {
    const style = getComputedStyle(row)
    return [style.paddingTop, style.minHeight]
  })
}

const PADDING_BELOW: Record<string, string> = { "8px": "6px", "6px": "4px" }

function Rows({
  id,
  parts = OURS,
  spacing,
  className,
  itemClassName,
}: {
  id: string
  parts?: Parts
  spacing?: "sm"
  className?: string
  itemClassName?: string
}) {
  const ours = spacing ? { spacing } : {}
  return (
    <parts.Command data-testid={id} label={id} className={className} {...ours}>
      <parts.CommandList>
        <parts.CommandItem className={itemClassName}>
          One {id}
        </parts.CommandItem>
        <parts.CommandItem>Two {id}</parts.CommandItem>
      </parts.CommandList>
    </parts.Command>
  )
}

export const CommandSpacingInEveryStyle: Story = {
  render: () => (
    <div className="grid grid-cols-2 items-start gap-4">
      <Rows id="replica" parts={UPSTREAM} />
      <Rows id="default" />
      <Rows id="sm" spacing="sm" />
      <Rows
        id="caller"
        spacing="sm"
        className="**:data-[slot=command-item]:py-3"
      />
      <Rows id="row" spacing="sm" itemClassName="py-3" />
    </div>
  ),
  play: async ({ canvas }) => {
    const of = (id: string) => rows(canvas.getByTestId(id))
    const upstream = of("replica")
    const sm = upstream.map(([padding, height]) => [
      PADDING_BELOW[padding!],
      height === "28px" ? "24px" : height,
    ])
    await expect(of("default")).toEqual(upstream)
    await expect(of("sm")).toEqual(sm)
    // The caller's class on the command beats our rule.
    await expect(of("caller")).toEqual(sm.map(([, height]) => ["12px", height]))
    // The rule is more specific than a class on a row, so a row's loses.
    await expect(of("row")).toEqual(sm)
    // The command's own padding does not change.
    await expect(getComputedStyle(canvas.getByTestId("sm")).padding).toBe(
      getComputedStyle(canvas.getByTestId("replica")).padding
    )
    await expect(canvas.getByTestId("default")).not.toHaveAttribute(
      "data-spacing"
    )
    await expect(canvas.getByTestId("sm")).toHaveAttribute("data-spacing", "sm")
  },
}
