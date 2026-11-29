export const themes = ["default", "editorial", "soft", "bold"] as const

export type Theme = (typeof themes)[number]

export const themeLabels: Record<Theme, string> = {
  default: "Default",
  editorial: "Editorial",
  soft: "Soft",
  bold: "Bold",
}

export function isTheme(value: unknown): value is Theme {
  return themes.includes(value as Theme)
}
