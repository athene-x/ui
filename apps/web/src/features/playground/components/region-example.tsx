"use client"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@athene-x/ui/components/combobox"
import { Label } from "@athene-x/ui/components/label"

const regions = ["Bangkok", "Chiang Mai", "Khon Kaen", "Phuket", "Songkhla"]

export function RegionExample() {
  return (
    <div className="grid max-w-sm gap-2">
      <Label htmlFor="reporting-region">Reporting region</Label>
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
