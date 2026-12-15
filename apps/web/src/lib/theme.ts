// The look of the components is one of shadcn's styles, chosen by the
// style-<name> class on <html> (see globals.css, which loads every style's
// sheets). The list matches packages/ui/scripts/styles.ts.
export const styles = [
  "vega",
  "nova",
  "maia",
  "lyra",
  "mira",
  "luma",
  "sera",
  "rhea",
] as const

export type Style = (typeof styles)[number]

/** Storybook's default style. */
export const DEFAULT_STYLE: Style = "nova"

export const STYLE_COOKIE = "ui-style"

export function isStyle(value: unknown): value is Style {
  return (styles as readonly unknown[]).includes(value)
}

/** A missing, stale or hand-edited cookie falls back to the default style. */
export function parseStyle(value: string | undefined): Style {
  return isStyle(value) ? value : DEFAULT_STYLE
}

export function styleClass(style: Style): string {
  return `style-${style}`
}
