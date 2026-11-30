"use client"

import { useState } from "react"

import {
  NativeSelect,
  NativeSelectOption,
} from "@athene-x/ui/components/native-select"
import { isTheme, themeLabels, themes, type Theme } from "@athene-x/ui/themes"

import { THEME_COOKIE } from "@/lib/theme"

const ONE_YEAR = 60 * 60 * 24 * 365

function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === "default") {
    delete root.dataset.theme
    document.cookie = `${THEME_COOKIE}=; path=/; max-age=0; samesite=lax`
  } else {
    root.dataset.theme = theme
    document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${ONE_YEAR}; samesite=lax`
  }
}

export function ThemeSelect({ initial }: { initial: Theme }) {
  const [theme, setTheme] = useState(initial)

  return (
    <NativeSelect
      aria-label="Theme"
      value={theme}
      onChange={(event) => {
        const next = event.target.value
        if (!isTheme(next)) return
        setTheme(next)
        applyTheme(next)
      }}
    >
      {themes.map((value) => (
        <NativeSelectOption key={value} value={value}>
          {themeLabels[value]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}
