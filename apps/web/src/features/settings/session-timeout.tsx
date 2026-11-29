"use client"

import { useState } from "react"

import { Label } from "@athene-x/ui/components/label"
import { Slider } from "@athene-x/ui/components/slider"

export function SessionTimeout() {
  const [minutes, setMinutes] = useState(30)

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <Label id="timeout-label" render={<span />}>
          Session timeout
        </Label>
        <span aria-hidden="true" className="text-sm text-muted-foreground">
          {minutes} min
        </span>
      </div>
      <Slider
        aria-labelledby="timeout-label"
        min={5}
        max={60}
        step={5}
        value={minutes}
        onValueChange={setMinutes}
        getAriaValueText={(value) => `${value} minutes`}
      />
    </div>
  )
}
