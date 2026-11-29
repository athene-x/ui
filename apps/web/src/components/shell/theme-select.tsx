"use client"

import { useState } from "react"

import { THEME_COOKIE } from "@/lib/theme"
import { isTheme, themeLabels, themes, type Theme } from "@athene-x/ui/themes"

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
    <select
      aria-label="Theme"
      value={theme}
      onChange={(event) => {
        const next = event.target.value
        if (!isTheme(next)) return
        setTheme(next)
        applyTheme(next)
      }}
      className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
    >
      {themes.map((value) => (
        <option key={value} value={value}>
          {themeLabels[value]}
        </option>
      ))}
    </select>
  )
}
