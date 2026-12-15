"use client"

import { useState } from "react"

import {
  NativeSelect,
  NativeSelectOption,
} from "@athene-x/ui/components/native-select"

import {
  isStyle,
  STYLE_COOKIE,
  styleClass,
  styles,
  type Style,
} from "@/lib/theme"

const ONE_YEAR = 60 * 60 * 24 * 365

function applyStyle(next: Style) {
  const root = document.documentElement
  root.classList.remove(...styles.map(styleClass))
  root.classList.add(styleClass(next))
  document.cookie = `${STYLE_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`
}

export function ThemeSelect({ initial }: { initial: Style }) {
  const [style, setStyle] = useState(initial)

  return (
    <NativeSelect
      aria-label="Style"
      value={style}
      onChange={(event) => {
        const next = event.target.value
        if (!isStyle(next)) return
        applyStyle(next)
        setStyle(next)
      }}
    >
      {styles.map((value) => (
        <NativeSelectOption key={value} value={value}>
          {value.charAt(0).toUpperCase() + value.slice(1)}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}
