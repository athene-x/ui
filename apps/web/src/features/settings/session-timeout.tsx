"use client"

import { useState } from "react"

import {
  Item,
  ItemContent,
  ItemHeader,
  ItemTitle,
} from "@athene-x/ui/components/item"
import { Slider } from "@athene-x/ui/components/slider"

export function SessionTimeout() {
  const [minutes, setMinutes] = useState(30)

  return (
    <Item size="sm" variant="muted">
      <ItemHeader>
        <ItemTitle id="timeout-label" render={<span />}>
          Session timeout
        </ItemTitle>
        <span aria-hidden="true" className="text-sm text-muted-foreground">
          {minutes} min
        </span>
      </ItemHeader>
      <ItemContent>
        <Slider
          aria-labelledby="timeout-label"
          min={5}
          max={60}
          step={5}
          value={minutes}
          onValueChange={setMinutes}
          getAriaValueText={(value) => `${value} minutes`}
        />
      </ItemContent>
    </Item>
  )
}
