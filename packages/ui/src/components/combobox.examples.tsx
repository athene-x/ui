import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxClear,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxStatus,
  ComboboxValue,
} from "@athene-x/ui/components/combobox"
import { Label } from "@athene-x/ui/components/label"

// Upstream's built-in buttons have no name of their own; `openLabel`,
// `clearLabel` and `removeLabel` name them. While a popup is open Base UI
// hides the rest of the page from assistive technology, the label included,
// so an open example names its input with `aria-labelledby`.

const cities = ["Bangkok", "Chiang Mai", "Chiang Rai", "Phuket", "Krabi"]

function Cities() {
  return (
    <ComboboxContent>
      <ComboboxEmpty emptyLabel="No cities found" />
      <ComboboxList listLabel="Cities">
        {(city: string) => (
          <ComboboxItem key={city} value={city}>
            {city}
          </ComboboxItem>
        )}
      </ComboboxList>
    </ComboboxContent>
  )
}

// `controlSize`: `lg` is as high as a large Button.
export function Sizes() {
  return (
    <div className="grid w-64 gap-4">
      <div className="grid gap-2">
        <Label htmlFor="combobox-default">City</Label>
        <Combobox items={cities} defaultValue="Krabi">
          <ComboboxInput
            id="combobox-default"
            showClear
            openLabel="Show cities"
            clearLabel="Clear city"
          />
          <Cities />
        </Combobox>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="combobox-lg">City, large</Label>
        <Combobox items={cities} defaultValue="Krabi">
          <ComboboxInput
            id="combobox-lg"
            controlSize="lg"
            showClear
            openLabel="Show cities"
            clearLabel="Clear city"
          />
          <Cities />
        </Combobox>
      </div>
    </div>
  )
}

function Destinations({ size }: { size: "default" | "lg" }) {
  const id = `combobox-chips-${size}`
  return (
    <Combobox multiple items={cities} defaultValue={["Bangkok", "Phuket"]}>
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
        <ComboboxChipsInput id={id} />
        <ComboboxClear clearLabel="Clear destinations" />
      </ComboboxChips>
      <Cities />
    </Combobox>
  )
}

// `size` on `ComboboxChips`, for picking several values.
export function ChipSizes() {
  return (
    <div className="grid w-80 gap-4">
      <div className="grid gap-2">
        <Label htmlFor="combobox-chips-default">Destinations</Label>
        <Destinations size="default" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="combobox-chips-lg">Destinations, large</Label>
        <Destinations size="lg" />
      </div>
    </div>
  )
}

// `ComboboxStatus` while the options load, opened with `defaultOpen`.
export function Loading() {
  return (
    <div className="grid h-40 w-64 content-start gap-2">
      <Label id="combobox-loading-label">Customer</Label>
      <Combobox items={[]} defaultOpen>
        <ComboboxInput
          aria-labelledby="combobox-loading-label"
          showTrigger={false}
        />
        <ComboboxContent>
          <ComboboxStatus loading loadingLabel="Loading customers" />
          <ComboboxList listLabel="Customers" />
        </ComboboxContent>
      </Combobox>
    </div>
  )
}

// `emptyLabel` when nothing matches what was typed, opened with
// `defaultOpen`.
export function Empty() {
  return (
    <div className="grid h-40 w-64 content-start gap-2">
      <Label id="combobox-empty-label">City</Label>
      <Combobox items={cities} defaultOpen defaultInputValue="Paris">
        <ComboboxInput
          aria-labelledby="combobox-empty-label"
          showTrigger={false}
        />
        <Cities />
      </Combobox>
    </div>
  )
}
