import { Combobox as ComboboxPrimitive } from "@base-ui/react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconSearch } from "@tabler/icons-react"
import { cn } from "cn"
import * as React from "react"
import { useState } from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxClear,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
  ComboboxStatus,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
} from "@athene-x/ui/components/combobox"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@athene-x/ui/components/input-group"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  silenceWarnings,
  snapshot,
} from "../internal/story"

// Upstream's built-in buttons (the trigger and clear buttons of
// ComboboxInput, the remove button of ComboboxChip) have no name of their own;
// the labels that name them are ours and opt-in. So every visible story here
// passes them, and the copies compared with upstream's props alone that show
// such a button render in a hidden container (ComboboxMatchesUpstream).

const meta = {
  title: "Components/Combobox",
  component: ComboboxInput,
} satisfies Meta<typeof ComboboxInput>
export default meta
type Story = StoryObj<typeof meta>

const cities = ["Bangkok", "Chiang Mai", "Chiang Rai", "Phuket", "Krabi"]
const list = (city: string) => (
  <ComboboxItem key={city} value={city} disabled={city === "Chiang Rai"}>
    {city}
  </ComboboxItem>
)

/** Measures after the open animation, not halfway through it. */
async function settle(element: HTMLElement) {
  await Promise.all(
    element
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished)
  )
}

const groupOf = (element: HTMLElement) =>
  element.closest<HTMLElement>('[data-slot="input-group"]')!

function CityPicker() {
  const [value, setValue] = useState<string | null>(null)
  return (
    <Combobox
      items={cities}
      value={value}
      onValueChange={setValue}
      autoHighlight
    >
      <ComboboxInput
        aria-label="City"
        showClear
        openLabel="Show cities"
        clearLabel="Clear city"
        className="w-44"
      />
      <ComboboxContent>
        <ComboboxEmpty emptyLabel="No cities found" />
        <ComboboxList listLabel="Cities">{list}</ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

// Upstream's order and conditions: the trigger shows while there is nothing
// to clear; once there is, the clear button shows and hides the trigger.
export const Keyboard: Story = {
  render: () => <CityPicker />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "City" })
    // nova: upstream's cn-input-group is h-8.
    await expect(groupOf(input).offsetHeight).toBe(32)
    const trigger = canvas.getByLabelText("Show cities")
    await expect(trigger).toBeVisible()
    await expect(canvas.queryByLabelText("Clear city")).toBeNull()

    await userEvent.tab()
    await expect(input).toHaveFocus()
    await userEvent.type(input, "Chiang")
    await expect(
      await screen.findByRole("option", { name: "Chiang Rai" })
    ).toHaveAttribute("aria-disabled", "true")
    await expect(screen.queryByRole("option", { name: "Phuket" })).toBeNull()
    await userEvent.keyboard("{Enter}")
    await expect(input).toHaveValue("Chiang Mai")

    const clear = await canvas.findByRole("button", { name: "Clear city" })
    await expect(trigger).not.toBeVisible()
    await userEvent.click(clear)
    await expect(input).toHaveValue("")
    await waitFor(() =>
      expect(canvas.queryByLabelText("Clear city")).toBeNull()
    )
    await expect(trigger).toBeVisible()

    await userEvent.type(input, "missing")
    const empty = await screen.findByText("No cities found")
    await expect(empty).toHaveAttribute("role", "status")
    await userEvent.keyboard("{Escape}")
    await expect(input).toHaveFocus()
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  }),
}

export const Multiple: Story = {
  render: function Example() {
    const anchor = useComboboxAnchor()
    return (
      <Combobox multiple items={cities} defaultValue={["Bangkok"]}>
        <ComboboxChips ref={anchor} className="w-56">
          <ComboboxValue>
            {(selected: string[]) =>
              selected.map((city) => (
                <ComboboxChip key={city} removeLabel={`Remove ${city}`}>
                  {city}
                </ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxChipsInput aria-label="Destination cities" />
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty emptyLabel="No cities found" />
          <ComboboxList listLabel="Cities">{list}</ComboboxList>
        </ComboboxContent>
      </Combobox>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "Destination cities" })
    await userEvent.type(input, "Phu")
    await userEvent.click(await screen.findByRole("option", { name: "Phuket" }))
    await expect(
      canvas.getByRole("button", { name: "Remove Phuket" })
    ).toBeVisible()
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove Bangkok" })
    )
    await expect(
      canvas.queryByRole("button", { name: "Remove Bangkok" })
    ).toBeNull()
  }),
}

// ComboboxClear is upstream's clear button, exported, so it can sit in other
// markup such as the chips of a multiple combobox.
export const ClearPart: Story = {
  render: function Example() {
    const anchor = useComboboxAnchor()
    return (
      <Combobox multiple items={cities} defaultValue={["Bangkok", "Krabi"]}>
        <ComboboxChips ref={anchor} className="w-64">
          <ComboboxValue>
            {(selected: string[]) =>
              selected.map((city) => (
                <ComboboxChip key={city} removeLabel={`Remove ${city}`}>
                  {city}
                </ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxChipsInput aria-label="Stops" />
          <ComboboxClear clearLabel="Clear stops" />
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxList listLabel="Cities">{list}</ComboboxList>
        </ComboboxContent>
      </Combobox>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const clear = canvas.getByRole("button", { name: "Clear stops" })
    await expect(clear).toHaveAttribute("data-slot", "combobox-clear")
    await userEvent.click(clear)
    await waitFor(() =>
      expect(canvas.queryByRole("button", { name: /^Remove/ })).toBeNull()
    )
    await waitFor(() =>
      expect(canvas.queryByRole("button", { name: "Clear stops" })).toBeNull()
    )
  }),
}

const statusOf = () =>
  document.querySelector<HTMLElement>('[data-slot="combobox-status"]')!

export const Async: Story = {
  render: function Example() {
    const [loading, setLoading] = useState(true)
    return (
      <div className="grid w-48 gap-2">
        <Combobox items={[]}>
          <ComboboxInput
            aria-label="ตัวเลือก"
            controlSize="lg"
            openLabel="แสดงตัวเลือก"
          />
          <ComboboxContent>
            <ComboboxStatus loading={loading} loadingLabel="กำลังโหลด" />
            <ComboboxEmpty>{loading ? null : "ไม่พบตัวเลือก"}</ComboboxEmpty>
            <ComboboxList listLabel="รายการตัวเลือก" />
          </ComboboxContent>
        </Combobox>
        {loading && (
          <button type="button" onClick={() => setLoading(false)}>
            Finish request
          </button>
        )}
        <Combobox items={cities}>
          <ComboboxInput
            aria-label="Disabled city"
            showClear
            disabled
            openLabel="Show cities"
          />
        </Combobox>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "ตัวเลือก" })
    // nova: controlSize="lg" is as high as cn-button-size-lg's h-9.
    await expect(groupOf(input).offsetHeight).toBe(36)
    await expect(
      canvas.getByRole("combobox", { name: "Disabled city" })
    ).toBeDisabled()
    await userEvent.click(canvas.getByRole("button", { name: "แสดงตัวเลือก" }))
    const loading = await screen.findByText("กำลังโหลด")
    await waitFor(() => expect(loading).toBeVisible())
    await expect(loading).toHaveAttribute("data-slot", "combobox-status")
    await expect(loading).toHaveAttribute("role", "status")
    await expect(screen.queryByText("ไม่พบตัวเลือก")).toBeNull()
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
    await userEvent.click(
      canvas.getByRole("button", { name: "Finish request" })
    )
    await userEvent.click(canvas.getByRole("button", { name: "แสดงตัวเลือก" }))
    const empty = await screen.findByText("ไม่พบตัวเลือก")
    await waitFor(() => expect(empty).toBeVisible())
    await expect(
      screen.getByRole("listbox", { name: "รายการตัวเลือก" })
    ).toBeInTheDocument()
    // Idle, the status stays rendered (Base UI's live region must not be
    // display: none) and takes no room.
    const status = statusOf()
    await expect(status).toBeEmptyDOMElement()
    await expect(getComputedStyle(status).display).toBe("flex")
    await expect(status.offsetHeight).toBe(0)
    // While a popup is open Base UI hides the rest of the page from
    // assistive technology, which axe flags on the other combobox.
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  }),
}

const regions = [
  { label: "North", items: ["Chiang Mai", "Chiang Rai"] },
  { label: "South", items: ["Phuket", "Krabi"] },
]

const onValueChange = fn()

export const Grouped: Story = {
  beforeEach: () => onValueChange.mockClear(),
  render: () => (
    <Combobox
      items={regions}
      onValueChange={(value: string | null) => onValueChange(value)}
    >
      <ComboboxInput
        aria-label="Province"
        showTrigger={false}
        className="w-44"
      />
      <ComboboxContent>
        <ComboboxEmpty emptyLabel="No provinces found" />
        <ComboboxList listLabel="Options">
          {(region: (typeof regions)[number], index: number) => (
            <ComboboxGroup key={region.label} items={region.items}>
              {index > 0 && <ComboboxSeparator />}
              <ComboboxLabel>{region.label}</ComboboxLabel>
              <ComboboxCollection>
                {(province: string) => (
                  <ComboboxItem key={province} value={province}>
                    {province}
                  </ComboboxItem>
                )}
              </ComboboxCollection>
            </ComboboxGroup>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "Province" })
    await expect(canvas.queryByRole("button")).toBeNull()
    await userEvent.tab()
    await expect(input).toHaveAttribute("aria-expanded", "false")
    await userEvent.keyboard("{ArrowDown}")
    const listbox = await screen.findByRole("listbox", { name: "Options" })
    await expect(input).toHaveAttribute("aria-expanded", "true")

    const south = within(listbox).getByRole("group", { name: "South" })
    await expect(south).toHaveAttribute("data-slot", "combobox-group")
    await expect(within(south).getAllByRole("option")).toHaveLength(2)
    await expect(
      listbox.querySelectorAll('[data-slot="combobox-separator"]')
    ).toHaveLength(1)

    // Arrow keys move the highlight; focus stays in the input.
    await userEvent.keyboard("{ArrowDown}{ArrowDown}")
    const phuket = within(listbox).getByRole("option", { name: "Phuket" })
    await expect(phuket).toHaveAttribute("data-highlighted")
    await expect(input).toHaveFocus()
    await expect(input).toHaveAttribute("aria-activedescendant", phuket.id)
    await userEvent.keyboard("{Enter}")
    await expect(onValueChange.mock.calls).toEqual([["Phuket"]])
    await expect(input).toHaveValue("Phuket")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  }),
}

export const ChipsKeyboard: Story = {
  render: function Example() {
    const anchor = useComboboxAnchor()
    const [value, setValue] = useState(["Bangkok", "Phuket"])
    return (
      <div className="grid w-56 gap-2">
        <Combobox
          multiple
          items={cities}
          value={value}
          onValueChange={setValue}
        >
          <ComboboxChips ref={anchor}>
            <ComboboxValue>
              {(selected: string[]) =>
                selected.map((city) => (
                  <ComboboxChip key={city} showRemove={false} aria-label={city}>
                    {city}
                  </ComboboxChip>
                ))
              }
            </ComboboxValue>
            <ComboboxChipsInput aria-label="Stops" />
          </ComboboxChips>
          <ComboboxContent anchor={anchor}>
            <ComboboxEmpty emptyLabel="No cities found" />
            <ComboboxList listLabel="Cities">{list}</ComboboxList>
          </ComboboxContent>
        </Combobox>
        <output aria-label="Selected stops">{value.join(", ")}</output>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "Stops" })
    const selected = canvas.getByLabelText("Selected stops")
    const chips = input.closest<HTMLElement>('[data-slot="combobox-chips"]')!
    // nova: upstream's cn-combobox-chips is min-h-8.
    await expect(getComputedStyle(chips).minHeight).toBe("32px")
    await expect(canvas.queryByRole("button")).toBeNull()
    await expect(input).toHaveAttribute("data-slot", "combobox-chip-input")

    // Backspace in the empty input removes the last chip.
    await userEvent.click(input)
    await userEvent.keyboard("{Backspace}")
    await expect(selected).toHaveTextContent("Bangkok")
    await expect(selected).not.toHaveTextContent("Phuket")

    await userEvent.keyboard("{ArrowLeft}")
    const chip = chips.querySelector<HTMLElement>(
      '[data-slot="combobox-chip"]'
    )!
    await expect(chip).toHaveFocus()
    await userEvent.keyboard("{Delete}")
    await expect(selected).toBeEmptyDOMElement()
    await expect(input).toHaveFocus()
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  }),
}

// Upstream's trigger is a plain button; pass a Button as `render` for its
// look, as upstream's example does.
export const TriggerButton: Story = {
  render: () => (
    <div className="flex gap-2">
      <Combobox items={cities}>
        {/* The combobox role isn't named by its content, so it needs a label. */}
        <ComboboxTrigger
          aria-label="City"
          render={<Button variant="outline" />}
        >
          <ComboboxValue placeholder="Pick a city" />
        </ComboboxTrigger>
        <ComboboxContent aria-label="Cities" className="w-56">
          <ComboboxInput aria-label="Search cities" showTrigger={false} />
          <ComboboxEmpty emptyLabel="No cities found" />
          <ComboboxList listLabel="Cities">{list}</ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Combobox items={cities}>
        <ComboboxTrigger
          openLabel="Browse cities"
          render={<Button variant="outline" size="icon" />}
        />
        <ComboboxContent aria-label="Cities" className="w-56">
          <ComboboxInput aria-label="Filter cities" showTrigger={false} />
          <ComboboxList listLabel="Cities">{list}</ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Combobox items={cities}>
        <ComboboxTrigger openLabel="Show regions" aria-label="Region" />
        <ComboboxContent aria-label="Regions" className="w-56">
          <ComboboxInput aria-label="Filter regions" showTrigger={false} />
          <ComboboxList listLabel="Regions">{list}</ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "City" })
    const iconTrigger = canvas.getByRole("combobox", { name: "Browse cities" })
    await expect(trigger).toHaveAttribute("data-slot", "combobox-trigger")
    await expect(trigger).toHaveTextContent("Pick a city")
    // nova: Button's default h-8 and icon size-8.
    await expect(trigger.getBoundingClientRect().height).toBe(32)
    await expect(iconTrigger.getBoundingClientRect().width).toBe(32)
    // An aria-label of the caller's wins over openLabel.
    await expect(
      canvas.getByRole("combobox", { name: "Region" })
    ).toHaveAttribute("aria-label", "Region")

    await userEvent.click(trigger)
    const search = await screen.findByRole("combobox", {
      name: "Search cities",
    })
    await waitFor(() => expect(search).toHaveFocus())
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await userEvent.keyboard("Phu{ArrowDown}{Enter}")
    await waitFor(() => expect(trigger).toHaveTextContent("Phuket"))
    await waitFor(() => expect(trigger).toHaveFocus())
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  }),
}

// Review Focus 2: the HTML `size` (character width) still reaches the
// <input>; the height is `controlSize`. `inputClassName` goes to the <input>,
// `className` to the group.
export const HtmlSizeAndInputClassName: Story = {
  render: () => (
    <div className="grid max-w-xs gap-2">
      <Combobox items={cities}>
        <ComboboxInput
          size={20}
          controlSize="lg"
          aria-label="Postcode"
          showTrigger={false}
          className="w-auto"
        />
      </Combobox>
      <Combobox items={cities}>
        <ComboboxInput
          size={20}
          aria-label="Reference"
          showTrigger={false}
          inputClassName="font-mono"
          className="w-60"
        />
      </Combobox>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const postcode = canvas.getByRole("combobox", { name: "Postcode" })
    const reference = canvas.getByRole("combobox", { name: "Reference" })
    await expect(postcode).toHaveAttribute("size", "20")
    await expect(reference).toHaveAttribute("size", "20")
    await expect(groupOf(postcode).offsetHeight).toBe(36)
    // controlSize is a prop, not an attribute.
    await expect(postcode).not.toHaveAttribute("controlsize")
    await expect(groupOf(postcode)).not.toHaveAttribute("controlsize")
    await expect(reference).toHaveClass("font-mono")
    await expect(groupOf(reference)).not.toHaveClass("font-mono")
    await expect(groupOf(reference)).toHaveClass("w-60")
    await expect(getComputedStyle(reference).fontFamily).toMatch(/mono/i)
  }),
}

// The Portal and Positioner props ComboboxContent passes on; upstream's own
// values (sideOffset 6, align start) stay.
export const ContentProps: Story = {
  render: function Example() {
    const [target, setTarget] = useState<HTMLDivElement | null>(null)
    return (
      <div className="grid gap-4">
        <Combobox items={cities}>
          <ComboboxInput
            aria-label="Kept city"
            showTrigger={false}
            className="w-44"
          />
          <ComboboxContent
            keepMounted
            container={target}
            positionMethod="fixed"
          >
            <ComboboxList listLabel="Kept cities">{list}</ComboboxList>
          </ComboboxContent>
        </Combobox>
        <div data-testid="portal-target" ref={setTarget} />
        <Combobox items={cities}>
          <ComboboxInput
            aria-label="Padded city"
            showTrigger={false}
            className="w-44"
          />
          <ComboboxContent collisionPadding={40}>
            <ComboboxList listLabel="Padded cities">{list}</ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const target = canvas.getByTestId("portal-target")
    // Kept mounted while closed, in the given container.
    const kept = within(target).getByRole("listbox", {
      name: "Kept cities",
      hidden: true,
    })
    await expect(kept).not.toBeVisible()
    const keptInput = canvas.getByRole("combobox", { name: "Kept city" })
    await userEvent.click(keptInput)
    await userEvent.keyboard("{ArrowDown}")
    await waitFor(() => expect(kept).toBeVisible())
    const keptPopup = kept.closest<HTMLElement>(
      '[data-slot="combobox-content"]'
    )!
    await settle(keptPopup)
    const keptPositioner = keptPopup.parentElement!
    await expect(getComputedStyle(keptPositioner).position).toBe("fixed")
    // Upstream's sideOffset 6 and align start; Base UI's own collision
    // padding (5px) leaves the popup at the input's left edge.
    const keptGroup = groupOf(keptInput).getBoundingClientRect()
    const keptBox = keptPositioner.getBoundingClientRect()
    await expect(Math.round(keptBox.top - keptGroup.bottom)).toBe(6)
    await expect(Math.abs(keptBox.left - keptGroup.left)).toBeLessThanOrEqual(1)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(kept).not.toBeVisible())
    await expect(target).toContainElement(kept)

    const input = canvas.getByRole("combobox", { name: "Padded city" })
    await userEvent.click(input)
    await userEvent.keyboard("{ArrowDown}")
    const listbox = await screen.findByRole("listbox", {
      name: "Padded cities",
    })
    const popup = listbox.closest<HTMLElement>(
      '[data-slot="combobox-content"]'
    )!
    await settle(popup)
    const positioner = popup.parentElement!
    const group = groupOf(input).getBoundingClientRect()
    const box = positioner.getBoundingClientRect()
    await expect(getComputedStyle(positioner).position).toBe("absolute")
    await expect(Math.round(box.top - group.bottom)).toBe(6)
    // The input starts 16px from the edge; collisionPadding moves the popup
    // to 40px from it.
    await expect(Math.round(group.left)).toBe(16)
    await expect(Math.round(box.left)).toBe(40)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  }),
}

// Upstream's combobox, copied from its combobox.tsx
// (scripts/replicas.test.ts keeps the copy equal), to compare with. Its
// Button and input group parts are ours, which render as upstream's with
// upstream's props. useComboboxAnchor is left out: renamed it would not read
// as a hook.
// upstream-replica: combobox Combobox ComboboxValue ComboboxTrigger ComboboxClear ComboboxInput ComboboxContent ComboboxList ComboboxItem ComboboxGroup ComboboxLabel ComboboxCollection ComboboxEmpty ComboboxSeparator ComboboxChips ComboboxChip ComboboxChipsInput
const UpstreamCombobox = ComboboxPrimitive.Root

function UpstreamComboboxValue({ ...props }: ComboboxPrimitive.Value.Props) {
  return <ComboboxPrimitive.Value data-slot="combobox-value" {...props} />
}

function UpstreamComboboxTrigger({
  className,
  children,
  ...props
}: ComboboxPrimitive.Trigger.Props) {
  return (
    <ComboboxPrimitive.Trigger
      data-slot="combobox-trigger"
      className={cn("cn-combobox-trigger", className)}
      {...props}
    >
      {children}
      <IconPlaceholder
        lucide="ChevronDownIcon"
        tabler="IconChevronDown"
        hugeicons="ArrowDown01Icon"
        phosphor="CaretDownIcon"
        remixicon="RiArrowDownSLine"
        className="cn-combobox-trigger-icon pointer-events-none"
      />
    </ComboboxPrimitive.Trigger>
  )
}

function UpstreamComboboxClear({
  className,
  ...props
}: ComboboxPrimitive.Clear.Props) {
  return (
    <ComboboxPrimitive.Clear
      data-slot="combobox-clear"
      render={<InputGroupButton variant="ghost" size="icon-xs" />}
      className={cn("cn-combobox-clear", className)}
      {...props}
    >
      <IconPlaceholder
        lucide="XIcon"
        tabler="IconX"
        hugeicons="Cancel01Icon"
        phosphor="XIcon"
        remixicon="RiCloseLine"
        className="cn-combobox-clear-icon pointer-events-none"
      />
    </ComboboxPrimitive.Clear>
  )
}

function UpstreamComboboxInput({
  className,
  children,
  disabled = false,
  showTrigger = true,
  showClear = false,
  ...props
}: ComboboxPrimitive.Input.Props & {
  showTrigger?: boolean
  showClear?: boolean
}) {
  return (
    <InputGroup className={cn("cn-combobox-input w-auto", className)}>
      <ComboboxPrimitive.Input
        render={<InputGroupInput disabled={disabled} />}
        {...props}
      />
      <InputGroupAddon align="inline-end">
        {showTrigger && (
          <InputGroupButton
            size="icon-xs"
            variant="ghost"
            render={<UpstreamComboboxTrigger />}
            data-slot="input-group-button"
            className="group-has-data-[slot=combobox-clear]/input-group:hidden data-pressed:bg-transparent"
            disabled={disabled}
          />
        )}
        {showClear && <UpstreamComboboxClear disabled={disabled} />}
      </InputGroupAddon>
      {children}
    </InputGroup>
  )
}

function UpstreamComboboxContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  anchor,
  ...props
}: ComboboxPrimitive.Popup.Props &
  Pick<
    ComboboxPrimitive.Positioner.Props,
    "side" | "align" | "sideOffset" | "alignOffset" | "anchor"
  >) {
  return (
    <ComboboxPrimitive.Portal>
      <ComboboxPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        className="isolate z-50"
      >
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          data-chips={!!anchor}
          className={cn(
            "cn-combobox-content cn-combobox-content-logical cn-menu-target cn-menu-translucent group/combobox-content relative max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) min-w-[calc(var(--anchor-width)+--spacing(7))] origin-(--transform-origin) data-[chips=true]:min-w-(--anchor-width)",
            className
          )}
          {...props}
        />
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  )
}

function UpstreamComboboxList({
  className,
  ...props
}: ComboboxPrimitive.List.Props) {
  return (
    <ComboboxPrimitive.List
      data-slot="combobox-list"
      className={cn(
        "cn-combobox-list overflow-y-auto overscroll-contain",
        className
      )}
      {...props}
    />
  )
}

function UpstreamComboboxItem({
  className,
  children,
  ...props
}: ComboboxPrimitive.Item.Props) {
  return (
    <ComboboxPrimitive.Item
      data-slot="combobox-item"
      className={cn(
        "cn-combobox-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      {children}
      <ComboboxPrimitive.ItemIndicator
        render={<span className="cn-combobox-item-indicator" />}
      >
        <IconPlaceholder
          lucide="CheckIcon"
          tabler="IconCheck"
          hugeicons="Tick02Icon"
          phosphor="CheckIcon"
          remixicon="RiCheckLine"
          className="cn-combobox-item-indicator-icon pointer-events-none"
        />
      </ComboboxPrimitive.ItemIndicator>
    </ComboboxPrimitive.Item>
  )
}

function UpstreamComboboxGroup({
  className,
  ...props
}: ComboboxPrimitive.Group.Props) {
  return (
    <ComboboxPrimitive.Group
      data-slot="combobox-group"
      className={cn("cn-combobox-group", className)}
      {...props}
    />
  )
}

function UpstreamComboboxLabel({
  className,
  ...props
}: ComboboxPrimitive.GroupLabel.Props) {
  return (
    <ComboboxPrimitive.GroupLabel
      data-slot="combobox-label"
      className={cn("cn-combobox-label", className)}
      {...props}
    />
  )
}

function UpstreamComboboxCollection({
  ...props
}: ComboboxPrimitive.Collection.Props) {
  return (
    <ComboboxPrimitive.Collection data-slot="combobox-collection" {...props} />
  )
}

function UpstreamComboboxEmpty({
  className,
  ...props
}: ComboboxPrimitive.Empty.Props) {
  return (
    <ComboboxPrimitive.Empty
      data-slot="combobox-empty"
      className={cn("cn-combobox-empty", className)}
      {...props}
    />
  )
}

function UpstreamComboboxSeparator({
  className,
  ...props
}: ComboboxPrimitive.Separator.Props) {
  return (
    <ComboboxPrimitive.Separator
      data-slot="combobox-separator"
      className={cn("cn-combobox-separator", className)}
      {...props}
    />
  )
}

function UpstreamComboboxChips({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof ComboboxPrimitive.Chips> &
  ComboboxPrimitive.Chips.Props) {
  return (
    <ComboboxPrimitive.Chips
      data-slot="combobox-chips"
      className={cn("cn-combobox-chips", className)}
      {...props}
    />
  )
}

function UpstreamComboboxChip({
  className,
  children,
  showRemove = true,
  ...props
}: ComboboxPrimitive.Chip.Props & {
  showRemove?: boolean
}) {
  return (
    <ComboboxPrimitive.Chip
      data-slot="combobox-chip"
      className={cn(
        "cn-combobox-chip has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
      {showRemove && (
        <ComboboxPrimitive.ChipRemove
          render={<Button variant="ghost" size="icon-xs" />}
          className="cn-combobox-chip-remove"
          data-slot="combobox-chip-remove"
        >
          <IconPlaceholder
            lucide="XIcon"
            tabler="IconX"
            hugeicons="Cancel01Icon"
            phosphor="XIcon"
            remixicon="RiCloseLine"
            className="cn-combobox-chip-indicator-icon pointer-events-none"
          />
        </ComboboxPrimitive.ChipRemove>
      )}
    </ComboboxPrimitive.Chip>
  )
}

function UpstreamComboboxChipsInput({
  className,
  ...props
}: ComboboxPrimitive.Input.Props) {
  return (
    <ComboboxPrimitive.Input
      data-slot="combobox-chip-input"
      className={cn(
        "cn-combobox-chip-input min-w-16 flex-1 outline-none",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

const upstreamParts = {
  Combobox: UpstreamCombobox,
  ComboboxValue: UpstreamComboboxValue,
  ComboboxTrigger: UpstreamComboboxTrigger,
  ComboboxInput: UpstreamComboboxInput,
  ComboboxContent: UpstreamComboboxContent,
  ComboboxList: UpstreamComboboxList,
  ComboboxItem: UpstreamComboboxItem,
  ComboboxGroup: UpstreamComboboxGroup,
  ComboboxLabel: UpstreamComboboxLabel,
  ComboboxCollection: UpstreamComboboxCollection,
  ComboboxEmpty: UpstreamComboboxEmpty,
  ComboboxSeparator: UpstreamComboboxSeparator,
  ComboboxChips: UpstreamComboboxChips,
  ComboboxChip: UpstreamComboboxChip,
  ComboboxChipsInput: UpstreamComboboxChipsInput,
}

type Parts = typeof upstreamParts

const ourParts: Parts = {
  Combobox,
  ComboboxValue,
  ComboboxTrigger,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxCollection,
  ComboboxEmpty,
  ComboboxSeparator,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipsInput,
}

type Case = {
  name: string
  render: (parts: Parts, side: string) => React.ReactNode
}

// Each case renders the same markup with our parts and with upstream's;
// `side` keeps names apart. Only forms upstream's props can name.
const upstreamCases: Case[] = [
  {
    name: "input without trigger",
    render: (p, side) => (
      <p.Combobox items={cities}>
        <p.ComboboxInput
          aria-label={`City ${side}`}
          placeholder="Pick a city"
          showTrigger={false}
        />
      </p.Combobox>
    ),
  },
  {
    name: "disabled input",
    render: (p, side) => (
      <p.Combobox items={cities}>
        <p.ComboboxInput
          aria-label={`Branch ${side}`}
          showTrigger={false}
          disabled
        />
      </p.Combobox>
    ),
  },
  {
    name: "invalid input",
    render: (p, side) => (
      <p.Combobox items={cities}>
        <p.ComboboxInput
          aria-label={`Office ${side}`}
          aria-invalid="true"
          showTrigger={false}
        />
      </p.Combobox>
    ),
  },
  {
    name: "input with an add-on",
    render: (p, side) => (
      <p.Combobox items={cities}>
        <p.ComboboxInput aria-label={`Search ${side}`} showTrigger={false}>
          <InputGroupAddon>
            <IconSearch aria-hidden="true" />
          </InputGroupAddon>
        </p.ComboboxInput>
      </p.Combobox>
    ),
  },
  {
    name: "chips",
    render: (p, side) => (
      <p.Combobox multiple items={cities} defaultValue={["Bangkok"]}>
        <p.ComboboxChips>
          <p.ComboboxValue>
            {(values: string[]) =>
              values.map((value) => (
                <p.ComboboxChip key={value} showRemove={false}>
                  {value}
                </p.ComboboxChip>
              ))
            }
          </p.ComboboxValue>
          <p.ComboboxChipsInput aria-label={`Cities ${side}`} />
        </p.ComboboxChips>
      </p.Combobox>
    ),
  },
  {
    name: "trigger",
    render: (p, side) => (
      <p.Combobox items={cities} defaultValue="Bangkok">
        <p.ComboboxTrigger
          aria-label={`Region ${side}`}
          render={<Button variant="outline" />}
        >
          <p.ComboboxValue />
        </p.ComboboxTrigger>
      </p.Combobox>
    ),
  },
]

// Upstream's built-in buttons, which have no name with upstream's props
// alone (see the top of this file), so these render in a hidden container.
const hiddenCases: Case[] = [
  {
    name: "input with trigger",
    render: (p, side) => (
      <p.Combobox items={cities}>
        <p.ComboboxInput aria-label={`Town ${side}`} />
      </p.Combobox>
    ),
  },
  {
    name: "input with clear",
    render: (p, side) => (
      <p.Combobox items={cities} defaultValue="Krabi">
        <p.ComboboxInput aria-label={`Stop ${side}`} showClear />
      </p.Combobox>
    ),
  },
  {
    name: "disabled input with clear",
    render: (p, side) => (
      <p.Combobox items={cities} defaultValue="Krabi">
        <p.ComboboxInput aria-label={`Hub ${side}`} showClear disabled />
      </p.Combobox>
    ),
  },
  {
    name: "chips with remove",
    render: (p, side) => (
      <p.Combobox multiple items={cities} defaultValue={["Bangkok", "Krabi"]}>
        <p.ComboboxChips>
          <p.ComboboxValue>
            {(values: string[]) =>
              values.map((value) => (
                <p.ComboboxChip key={value}>{value}</p.ComboboxChip>
              ))
            }
          </p.ComboboxValue>
          <p.ComboboxChipsInput aria-label={`Places ${side}`} />
        </p.ComboboxChips>
      </p.Combobox>
    ),
  },
  {
    name: "bare trigger",
    render: (p) => (
      <p.Combobox items={cities}>
        <p.ComboboxTrigger />
      </p.Combobox>
    ),
  },
]

// Base UI's hidden form <input> is position: fixed at 0, 0; contain-layout
// makes each case its containing block, so the boxes compare side by side.
function renderCases(cases: Case[], prefix: string) {
  return cases.map(({ name, render }, index) => (
    <div key={name} className="grid grid-cols-[16rem_16rem] gap-3">
      <div data-testid={`${prefix}ours-${index}`} className="contain-layout">
        {render(ourParts, "ours")}
      </div>
      <div
        data-testid={`${prefix}upstream-${index}`}
        className="contain-layout"
      >
        {render(upstreamParts, "upstream")}
      </div>
    </div>
  ))
}

function PopupCase({ parts: p, side }: { parts: Parts; side: string }) {
  return (
    <p.Combobox items={regions} open defaultValue="Phuket">
      <p.ComboboxInput
        aria-label={`Province ${side}`}
        showTrigger={false}
        className="w-56"
      />
      <p.ComboboxContent data-testid={`popup-${side}`}>
        <p.ComboboxEmpty>No provinces found.</p.ComboboxEmpty>
        <p.ComboboxList aria-label={`Provinces ${side}`}>
          {(region: (typeof regions)[number], index: number) => (
            <p.ComboboxGroup key={region.label} items={region.items}>
              {index > 0 && <p.ComboboxSeparator />}
              <p.ComboboxLabel>{region.label}</p.ComboboxLabel>
              <p.ComboboxCollection>
                {(province: string) => (
                  <p.ComboboxItem key={province} value={province}>
                    {province}
                  </p.ComboboxItem>
                )}
              </p.ComboboxCollection>
            </p.ComboboxGroup>
          )}
        </p.ComboboxList>
      </p.ComboboxContent>
    </p.Combobox>
  )
}

/** Each element's tag, class and attribute names, in document order. */
function shape(root: Element) {
  return [root, ...root.querySelectorAll("*")].map((element) => ({
    tag: element.tagName,
    className: element.getAttribute("class"),
    names: new Set(element.getAttributeNames()),
  }))
}

/**
 * Runs in every style. With upstream's props only, the combobox renders as
 * upstream's: every element has the same class and attribute names, and the
 * same computed style and box, for the input group, the chips, the trigger
 * and the open popup with its list, groups, labels, separator and items.
 */
export const ComboboxMatchesUpstream: Story = {
  // The hidden cases' unnamed icon buttons make Button warn, on purpose.
  beforeEach: silenceWarnings,
  render: function Example() {
    // Which popup is open: none at first, then ours, then upstream's. Each
    // mounts open in the same place, since a part that is display: none
    // (the empty message) has no box of its own to compare by.
    const [which, setWhich] = useState(-1)
    return (
      <div className="flex flex-col gap-3">
        <div hidden>
          {[-1, 0, 1].map((index) => (
            <button
              key={index}
              type="button"
              data-testid={`case-${index}`}
              onClick={() => setWhich(index)}
            >
              {index}
            </button>
          ))}
        </div>
        {renderCases(upstreamCases, "")}
        <div hidden>{renderCases(hiddenCases, "hidden-")}</div>
        <div>
          {which === 0 && <PopupCase parts={ourParts} side="ours" />}
          {which === 1 && <PopupCase parts={upstreamParts} side="upstream" />}
        </div>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const cases = [
      ...upstreamCases.map(({ name }, index) => ({ name, prefix: "", index })),
      ...hiddenCases.map(({ name }, index) => ({
        name,
        prefix: "hidden-",
        index,
      })),
    ]
    for (const { name, prefix, index } of cases) {
      const ours = canvas.getByTestId(`${prefix}ours-${index}`)
      const theirs = canvas.getByTestId(`${prefix}upstream-${index}`)
      await expect(shape(ours), name).toEqual(shape(theirs))
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }

    canvas.getByTestId("case-0").click()
    await screen.findByRole("listbox", { name: "Provinces ours" })
    const ours = screen.getByTestId("popup-ours")
    await settle(ours)
    const oursShape = shape(ours.parentElement!)
    const oursSnapshot = snapshot(ours)

    canvas.getByTestId("case-1").click()
    await screen.findByRole("listbox", { name: "Provinces upstream" })
    await waitFor(() =>
      expect(
        screen.queryByRole("listbox", { name: "Provinces ours" })
      ).toBeNull()
    )
    const theirs = screen.getByTestId("popup-upstream")
    await settle(theirs)
    await expect(oursShape).toEqual(shape(theirs.parentElement!))
    await expectSameSnapshot(oursSnapshot, snapshot(theirs))
    // While a popup is open Base UI hides the rest of the page from
    // assistive technology (aria-hidden), which axe flags on the focusable
    // cases, so the popup closes before axe runs.
    canvas.getByTestId("case--1").click()
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  },
}

/**
 * Runs in every style. `controlSize="lg"` on ComboboxInput and `size="lg"`
 * on ComboboxChips are as high as the style's `Button size="lg"`; without
 * the prop each is upstream's height; the caller's height class on the group
 * or the chips wins. ComboboxInput's `lg` is InputGroup's: the input follows
 * the group, so a height class on the input (`inputClassName`) loses.
 */
export const ComboboxSizeInEveryStyle: Story = {
  render: () => (
    <div className="grid w-80 gap-3">
      <Combobox items={cities}>
        <ComboboxInput aria-label="default" showTrigger={false} />
      </Combobox>
      <Combobox items={cities}>
        <UpstreamComboboxInput aria-label="upstream" showTrigger={false} />
      </Combobox>
      <div className="flex items-start gap-2">
        <Combobox items={cities}>
          <ComboboxInput
            aria-label="lg"
            controlSize="lg"
            openLabel="Show cities"
          />
        </Combobox>
        <Button size="lg">Save</Button>
      </div>
      <Combobox items={cities}>
        <ComboboxInput
          aria-label="caller"
          controlSize="lg"
          className="h-12"
          showTrigger={false}
        />
      </Combobox>
      <Combobox items={cities}>
        <ComboboxInput
          aria-label="caller on input"
          controlSize="lg"
          inputClassName="h-12"
          showTrigger={false}
        />
      </Combobox>
      <Combobox multiple items={cities}>
        <ComboboxChips>
          <ComboboxChipsInput aria-label="default chips" />
        </ComboboxChips>
      </Combobox>
      <Combobox multiple items={cities}>
        <UpstreamComboboxChips>
          <ComboboxChipsInput aria-label="upstream chips" />
        </UpstreamComboboxChips>
      </Combobox>
      <div className="flex items-start gap-2">
        <Combobox multiple items={cities} defaultValue={["Bangkok"]}>
          <ComboboxChips size="lg">
            <ComboboxValue>
              {(values: string[]) =>
                values.map((value) => (
                  <ComboboxChip key={value} removeLabel={`Remove ${value}`}>
                    {value}
                  </ComboboxChip>
                ))
              }
            </ComboboxValue>
            <ComboboxChipsInput aria-label="lg chips" />
          </ComboboxChips>
        </Combobox>
        <Button size="lg">Add</Button>
      </div>
      <Combobox multiple items={cities}>
        <ComboboxChips size="lg" className="min-h-12">
          <ComboboxChipsInput aria-label="caller chips" />
        </ComboboxChips>
      </Combobox>
    </div>
  ),
  play: async ({ canvas }) => {
    const box = (element: HTMLElement) => element.getBoundingClientRect()
    const input = (name: string) => canvas.getByRole("combobox", { name })
    const height = (name: string) => box(groupOf(input(name))).height
    const chips = (name: string) =>
      input(name).closest<HTMLElement>('[data-slot="combobox-chips"]')!
    const chipsHeight = (name: string) => box(chips(name)).height
    const save = box(canvas.getByRole("button", { name: "Save" })).height
    const add = box(canvas.getByRole("button", { name: "Add" })).height

    await expect(height("lg")).toBe(save)
    await expect(height("lg")).toBeGreaterThan(height("default"))
    await expect(groupOf(input("lg"))).not.toHaveAttribute("data-size")
    await expect(box(input("lg")).height).toBe(height("lg"))
    const trigger = canvas.getByRole("button", { name: "Show cities" })
    await expect(box(trigger).height).toBeLessThanOrEqual(height("lg"))
    await expect(chipsHeight("lg chips")).toBe(add)
    await expect(chipsHeight("lg chips")).toBeGreaterThan(
      chipsHeight("default chips")
    )
    await expect(chips("lg chips")).not.toHaveAttribute("data-size")

    await expect(height("default")).toBe(height("upstream"))
    await expect(box(input("default")).height).toBe(
      box(input("upstream")).height
    )
    await expect(chipsHeight("default chips")).toBe(
      chipsHeight("upstream chips")
    )

    await expect(height("caller")).toBe(48)
    await expect(height("caller on input")).toBe(height("lg"))
    await expect(box(input("caller on input")).height).toBe(height("lg"))
    await expect(chipsHeight("caller chips")).toBe(48)
  },
}

export const Matrix: Story = {
  render: function Example() {
    return (
      <div className="grid w-80 gap-3">
        {(["default", "lg"] as const).map((size) => (
          <React.Fragment key={size}>
            <Combobox items={cities}>
              <ComboboxInput
                aria-label={`${size} city`}
                placeholder="Pick a city"
                controlSize={size}
                openLabel="Show cities"
              />
            </Combobox>
            <Combobox items={cities} defaultValue="Krabi">
              <ComboboxInput
                aria-label={`${size} stop`}
                controlSize={size}
                showClear
                openLabel="Show stops"
                clearLabel="Clear stop"
              />
            </Combobox>
            <Combobox multiple items={cities} defaultValue={["Bangkok"]}>
              <ComboboxChips size={size}>
                <ComboboxValue>
                  {(values: string[]) =>
                    values.map((value) => (
                      <ComboboxChip key={value} removeLabel={`Remove ${value}`}>
                        {value}
                      </ComboboxChip>
                    ))
                  }
                </ComboboxValue>
                <ComboboxChipsInput aria-label={`${size} destinations`} />
                <ComboboxClear clearLabel="Clear destinations" />
              </ComboboxChips>
            </Combobox>
          </React.Fragment>
        ))}
        <Combobox items={cities}>
          <ComboboxTrigger openLabel="Browse cities" />
        </Combobox>
      </div>
    )
  },
}

export const MatrixDark = inDark(Matrix)

// The parts of ours inside the popup. On its own: while a popup is open Base
// UI hides the rest of the page from assistive technology, which axe flags
// on any other focusable control in the story.
export const MatrixOpen: Story = {
  render: () => (
    <Combobox items={cities} defaultOpen>
      <ComboboxInput
        aria-label="Open city"
        showTrigger={false}
        className="w-56"
      />
      <ComboboxContent>
        <ComboboxStatus loading loadingLabel="Loading cities" />
        <ComboboxEmpty emptyLabel="No cities found" />
        <ComboboxList listLabel="Open cities">{list}</ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
  // Not a reference play: axe checks the open popup in every style, after
  // this has seen it open.
  play: async () => {
    await screen.findByRole("listbox", { name: "Open cities" })
    await screen.findByText("Loading cities")
  },
}

export const MatrixOpenDark = inDark(MatrixOpen)
