import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, screen, userEvent, waitFor, within } from "storybook/test"

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxStatus,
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
            <ComboboxList optionsLabel="รายการตัวเลือก" />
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
