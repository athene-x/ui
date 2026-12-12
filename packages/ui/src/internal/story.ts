import type { StyleName } from "../../scripts/styles"

/** The style whose DOM-level checks run; the other styles only render. */
export const REFERENCE_STYLE: StyleName = "nova"

/**
 * Returns the play function in the reference style and undefined in every
 * other one. Behaviour is identical across styles, so it is asserted once.
 */
export function referencePlay<T>(play: T): T | undefined {
  return __ATHENE_STYLE__ === REFERENCE_STYLE ? play : undefined
}

/** The same story with `globals.theme` set to "dark". */
export function inDark<S extends { globals?: Record<string, unknown> }>(
  story: S
): S {
  return { ...story, globals: { ...story.globals, theme: "dark" } }
}
