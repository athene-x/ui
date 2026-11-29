import { isTheme, type Theme } from "@athene-x/ui/themes"

export const THEME_COOKIE = "ui-theme"

/** A missing, stale or hand-edited cookie falls back to the default theme. */
export function parseTheme(value: string | undefined): Theme {
  return isTheme(value) ? value : "default"
}
