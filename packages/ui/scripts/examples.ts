// What the smoke suite renders and the screenshots it must leave, as pure
// functions: no imports and no side effects, so the browser runner
// (src/internal/smoke.test.tsx), the Node guards (scripts/smoke.test.ts) and
// the CLI (scripts/smoke.ts) read the same rules.

/** Upstream's vendored examples, relative to src/internal. */
export const UPSTREAM_GLOB = "../examples/*-example.tsx"

/** Our own examples, relative to src/internal. */
export const OURS_GLOB = "../components/*.examples.tsx"

export type Mode = "light" | "dark"

export const MODES: readonly Mode[] = ["light", "dark"]

function pascalCase(kebab: string): string {
  return kebab
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("")
}

/**
 * The PascalCase name of an examples file, by the rule
 * scripts/vendor-upstream.ts names upstream's examples with:
 * `sidebar-floating-example.tsx` is "SidebarFloating" and our
 * `tag-input.examples.tsx` is "TagInput". A directory part is ignored.
 */
export function exampleName(file: string): string {
  const base = file.slice(file.lastIndexOf("/") + 1)
  const match = /^([a-z0-9-]+?)(?:-example|\.examples)\.tsx$/.exec(base)
  if (!match) throw new Error(`${file} is not an examples file`)
  return pascalCase(match[1]!)
}

/**
 * The names of the `export function <Name>(` declarations of a source. The
 * runner renders every export of an examples file, not only these; the two
 * agree because scripts/smoke.test.ts allows no other export in one.
 */
export function exampleExports(source: string): string[] {
  return [...source.matchAll(/^export function ([A-Za-z_$][\w$]*)\s*\(/gm)].map(
    (match) => match[1]!
  )
}

/** The file name, without extension, of one screenshot. */
export function shotId(component: string, example: string, mode: Mode): string {
  return `${component}.${example}.${mode}`
}

/** One example the smoke suite renders: a component and an example of it. */
export type Example = { component: string; example: string }

/**
 * Every example the smoke suite renders: each upstream example file as
 * `<Name>/<Name>Example`, and each `export function` of each of our
 * examples files as `<Component>/<Export>`.
 */
export function examplesOf(
  upstreamFiles: readonly string[],
  ours: readonly { file: string; source: string }[]
): Example[] {
  return [
    ...upstreamFiles.map((file) => {
      const name = exampleName(file)
      return { component: name, example: `${name}Example` }
    }),
    ...ours.flatMap(({ file, source }) =>
      exampleExports(source).map((example) => ({
        component: exampleName(file),
        example,
      }))
    ),
  ]
}

/**
 * The screenshot every full smoke run must leave, as `<style>/<shotId>.png`:
 * every example in both modes in every style.
 */
export function expectedShots(
  examples: readonly Example[],
  styles: readonly string[]
): string[] {
  return styles.flatMap((style) =>
    examples.flatMap(({ component, example }) =>
      MODES.map((mode) => `${style}/${shotId(component, example, mode)}.png`)
    )
  )
}

/** The expected screenshots that are not among `files`, in order. */
export function missingShots(
  expected: readonly string[],
  files: readonly string[]
): string[] {
  const found = new Set(files)
  return expected.filter((shot) => !found.has(shot))
}
