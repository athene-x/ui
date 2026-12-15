"use client"

import { useState } from "react"

import {
  Item,
  ItemContent,
  ItemHeader,
  ItemTitle,
} from "@athene-x/ui/components/item"
import { NumberField } from "@athene-x/ui/components/number-field"
import { Slider } from "@athene-x/ui/components/slider"

export function SessionTimeout() {
  const [minutes, setMinutes] = useState(30)

  return (
    <Item size="sm" variant="muted">
      <ItemHeader>
        <ItemTitle id="timeout-label" render={<span />}>
          Session timeout
        </ItemTitle>
        <NumberField
          aria-labelledby="timeout-label"
          className="w-32"
          min={5}
          max={60}
          step={5}
          value={minutes}
          onValueChange={(value) => setMinutes(value ?? 5)}
          suffix="min"
        />
      </ItemHeader>
      <ItemContent>
        <Slider
          aria-labelledby="timeout-label"
          min={5}
          max={60}
          step={5}
          value={minutes}
          onValueChange={(value) => {
            if (typeof value === "number") setMinutes(value)
          }}
          getAriaValueText={(value) => `${value} minutes`}
        />
      </ItemContent>
    </Item>
  )
}
