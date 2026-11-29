"use client"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@athene-x/ui/components/combobox"

const regions = ["Bangkok", "Chiang Mai", "Khon Kaen", "Phuket", "Songkhla"]

export function RegionExample() {
  return (
    <div className="grid max-w-sm gap-2">
      <label htmlFor="reporting-region" className="text-sm font-medium">
        Reporting region
      </label>
      <Combobox items={regions} autoHighlight>
        <ComboboxInput
          id="reporting-region"
          placeholder="Search regions"
          showClear
        />
        <ComboboxContent>
          <ComboboxEmpty emptyLabel="No matching region" />
          <ComboboxList>
            {(region: string) => (
              <ComboboxItem key={region} value={region}>
                {region}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
