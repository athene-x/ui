import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import {
  expect,
  fn,
  screen,
  spyOn,
  userEvent,
  waitFor,
  within,
} from "storybook/test"

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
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

const meta = {
  title: "Components/Combobox",
  component: ComboboxInput,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof ComboboxInput>
export default meta
type Story = StoryObj<typeof meta>

const cities = [
  "Bangkok",
  "Chiang Mai",
  "Chiang Rai",
  "Phuket",
  "NakhonSiThammaratInternationalAirport",
]
const list = (city: string) => (
  <ComboboxItem key={city} value={city} disabled={city === "Chiang Rai"}>
    {city}
  </ComboboxItem>
)

function CityPicker() {
  const [value, setValue] = useState<string | null>(null)
  return (
    <Combobox
      items={cities}
      value={value}
      onValueChange={setValue}
      autoHighlight
    >
      <ComboboxInput aria-label="City" showClear className="w-44" />
      <ComboboxContent>
        <ComboboxEmpty />
        <ComboboxList>{list}</ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

export const Keyboard: Story = {
  render: () => <CityPicker />,
  play: async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "City" })
    await expect(
      getComputedStyle(input.closest('[data-slot="input-group"]')!).height
    ).toBe("36px")
    await userEvent.tab()
    await expect(input).toHaveFocus()
    await userEvent.type(input, "Chiang")
    await expect(
      await screen.findByRole("option", { name: "Chiang Rai" })
    ).toHaveAttribute("aria-disabled", "true")
    await expect(screen.queryByRole("option", { name: "Phuket" })).toBeNull()
    await userEvent.keyboard("{Enter}")
    await expect(input).toHaveValue("Chiang Mai")
    const clear = canvas.getByRole("button", { name: "Clear selection" })
    await userEvent.click(clear)
    await expect(input).toHaveValue("")
    await userEvent.type(input, "missing")
    const empty = await screen.findByText("No options found")
    await expect(empty).toHaveAttribute("role", "status")
    await userEvent.keyboard("{Escape}")
    await expect(input).toHaveFocus()
  },
}

export const Multiple: Story = {
  render: function Example() {
    const anchor = useComboboxAnchor()
    return (
      <Combobox multiple items={cities} defaultValue={["Bangkok"]}>
        <ComboboxChips ref={anchor} size="sm" className="w-44">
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
          <ComboboxEmpty />
          <ComboboxList>{list}</ComboboxList>
        </ComboboxContent>
      </Combobox>
    )
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "Destination cities" })
    const chips = input.closest('[data-slot="combobox-chips"]')!
    await expect(getComputedStyle(chips).minHeight).toBe("32px")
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
  },
}

export const Async: Story = {
  render: function Example() {
    const [loading, setLoading] = useState(true)
    return (
      <div className="grid w-48 gap-2">
        <Combobox items={[]}>
          <ComboboxInput aria-label="ตัวเลือก" size="lg" openLabel="แสดงตัวเลือก" />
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
        <Combobox items={cities} disabled>
          <ComboboxInput aria-label="Disabled city" showClear />
        </Combobox>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "ตัวเลือก" })
    await expect(
      getComputedStyle(input.closest('[data-slot="input-group"]')!).height
    ).toBe("40px")
    await expect(
      canvas.getByRole("combobox", { name: "Disabled city" })
    ).toBeDisabled()
    await userEvent.click(canvas.getByRole("button", { name: "แสดงตัวเลือก" }))
    const loading = await screen.findByText("กำลังโหลด")
    await waitFor(() => expect(loading).toBeVisible())
    await expect(screen.queryByText("ไม่พบตัวเลือก")).toBeNull()
    await userEvent.keyboard("{Escape}")
    await userEvent.click(
      canvas.getByRole("button", { name: "Finish request" })
    )
    await userEvent.click(canvas.getByRole("button", { name: "แสดงตัวเลือก" }))
    const empty = await screen.findByText("ไม่พบตัวเลือก")
    await waitFor(() => expect(empty).toBeVisible())
    await expect(
      screen.getByRole("listbox", { name: "รายการตัวเลือก" })
    ).toBeInTheDocument()
  },
}

function documentTheme(theme: "bold" | "soft" | "editorial") {
  return () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = theme
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  }
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => <CityPicker />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show options" }))
    const listbox = await screen.findByRole("listbox")
    const popup = listbox.closest<HTMLElement>(
      '[data-slot="combobox-content"]'
    )!
    const option = within(listbox).getByRole("option", {
      name: /InternationalAirport/,
    })
    await waitFor(() => expect(popup.getBoundingClientRect().width).toBe(176))
    await expect(document.documentElement).toHaveClass("dark")
    await expect(getComputedStyle(popup).boxShadow).not.toBe("none")
    await expect(getComputedStyle(option).fontSize).toBe("14px")
    await expect(option.scrollWidth).toBeLessThanOrEqual(option.clientWidth)
    await userEvent.click(option)
    await expect(canvas.getByRole("combobox", { name: "City" })).toHaveValue(
      cities[4]
    )
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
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
        <ComboboxEmpty />
        <ComboboxList>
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
  play: async ({ canvas }) => {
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
  },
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
            <ComboboxEmpty />
            <ComboboxList>{list}</ComboboxList>
          </ComboboxContent>
        </Combobox>
        <output aria-label="Selected stops">{value.join(", ")}</output>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "Stops" })
    const selected = canvas.getByLabelText("Selected stops")
    const chips = input.closest('[data-slot="combobox-chips"]')!
    await expect(getComputedStyle(chips).minHeight).toBe("36px")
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
  },
}

export const TriggerButton: Story = {
  render: () => (
    <div className="flex gap-2">
      <Combobox items={cities}>
        {/* The combobox role isn't named by its content, so it needs a label. */}
        <ComboboxTrigger aria-label="City">
          <ComboboxValue placeholder="Pick a city" />
        </ComboboxTrigger>
        <ComboboxContent aria-label="Cities" className="w-56">
          <ComboboxInput
            aria-label="Search cities"
            showTrigger={false}
            size="sm"
          />
          <ComboboxEmpty />
          <ComboboxList>{list}</ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Combobox items={cities}>
        <ComboboxTrigger openLabel="Browse cities" />
        <ComboboxContent aria-label="Cities" className="w-56">
          <ComboboxInput aria-label="Filter cities" showTrigger={false} />
          <ComboboxList>{list}</ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "City" })
    const iconTrigger = canvas.getByRole("combobox", { name: "Browse cities" })
    await expect(trigger).toHaveAttribute("data-slot", "combobox-trigger")
    await expect(trigger).toHaveTextContent("Pick a city")
    await expect(trigger.getBoundingClientRect().height).toBe(36)
    // Without text the trigger is a square icon button.
    await expect(iconTrigger.getBoundingClientRect().width).toBe(36)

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
  },
}

export const UnnamedTriggerWarns: Story = {
  parameters: {
    a11y: { config: { rules: [{ id: "button-name", enabled: false }] } },
  },
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <div className="flex gap-2">
      <span id="unnamed-trigger-label">Branch</span>
      <Combobox items={cities}>
        <ComboboxTrigger aria-labelledby="unnamed-trigger-label">
          <ComboboxValue placeholder="Pick a branch" />
        </ComboboxTrigger>
        <ComboboxContent aria-label="Branches">
          <ComboboxInput aria-label="Search branches" showTrigger={false} />
          <ComboboxList>{list}</ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Combobox items={cities}>
        <ComboboxTrigger>
          <ComboboxValue placeholder="Pick a city" />
        </ComboboxTrigger>
        <ComboboxContent aria-label="Cities">
          <ComboboxInput aria-label="Search cities" showTrigger={false} />
          <ComboboxList>{list}</ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("combobox", { name: "Branch" })).toBeVisible()
    await waitFor(() => expect(console.warn).toHaveBeenCalledOnce())
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringMatching(/^ComboboxTrigger: .*aria-label/),
      canvas.getByText("Pick a city").closest("[data-slot=combobox-trigger]")
    )
  },
}
