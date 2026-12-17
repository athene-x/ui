// Keeps the demo app's /server-components page complete: it renders every
// value export of every component file without a "use client" directive, from
// files that have none either, and it passes `render` made in a server
// component to the client parts that read it. A component that needs the
// client without saying so then fails the app's build, not a project's.
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"

const packageDir = path.resolve(import.meta.dirname, "..")
const componentsDir = path.join(packageDir, "src/components")
const webSrc = path.resolve(packageDir, "../../apps/web/src")
const pageFile = "app/(demo)/server-components/page.tsx"
const featureDir = "features/server-components"

/** Client parts that read `render`, each given one by the page. */
const renderTakers = [
  "Label",
  "FieldContent",
  "FieldSet",
  "InputGroup",
  "InputGroupAddon",
  "Direction",
]

const directive = /^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*["']use client["']/

/**
 * The component files a server component can import: `*.tsx` in `dir` that
 * do not start with a "use client" directive, without examples, tests and
 * `*-client.tsx` files. Names without the extension, sorted.
 */
function serverSafeComponents(dir: string): string[] {
  return (
    readdirSync(dir)
      .filter(
        (file) =>
          file.endsWith(".tsx") &&
          !/\.(examples|browser\.test|type-test)\.tsx$|-client\.tsx$/.test(
            file
          ) &&
          !directive.test(readFileSync(path.join(dir, file), "utf8"))
      )
      .map((file) => file.slice(0, -".tsx".length))
      // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
      .sort()
  )
}

/** Names in a `{ … }` list, without `type` entries; `a as b` gives `side`. */
function names(list: string, side: "local" | "exported"): string[] {
  return list
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "" && !entry.startsWith("type "))
    .map((entry) => {
      const [local, exported] = entry.split(/\s+as\s+/)
      return side === "local" ? local! : (exported ?? local!)
    })
}

/** The value names a component file exports with `export { … }`. */
function valueExports(source: string): string[] {
  return [...source.matchAll(/^export \{([^}]*)\}/gm)].flatMap((match) =>
    names(match[1]!, "exported")
  )
}

/** The value names a page file imports from each component, by component. */
function componentImports(source: string): Map<string, string[]> {
  const imports = new Map<string, string[]>()
  for (const match of source.matchAll(
    /^import \{([^}]*)\} from "@athene-x\/ui\/components\/([^"]+)"/gm
  )) {
    const name = match[2]!
    imports.set(name, [
      ...(imports.get(name) ?? []),
      ...names(match[1]!, "local"),
    ])
  }
  return imports
}

/**
 * What keeps the page from proving the components render in a server
 * component. `components` maps a component file's name to its value exports;
 * `pageFiles` maps a page file's path (from apps/web/src) to its source.
 */
function serverPageProblems(input: {
  components: Map<string, string[]>
  pageFiles: Map<string, string>
}): string[] {
  const problems: string[] = []
  const rendered = new Map<string, Set<string>>()
  for (const [file, source] of input.pageFiles) {
    // Anywhere in the file, not only at the top: a misplaced directive is a
    // mistake the guard should still report.
    if (/["']use client["']/.test(source)) {
      problems.push(`${file}: has a use client directive`)
    }
    for (const [name, imported] of componentImports(source)) {
      const set = rendered.get(name) ?? new Set<string>()
      for (const value of imported) {
        set.add(value)
      }
      rendered.set(name, set)
    }
  }
  for (const [name, exported] of input.components) {
    for (const value of exported) {
      if (!rendered.get(name)?.has(value)) {
        problems.push(`${name}: ${value} is not rendered on /server-components`)
      }
    }
  }
  const renderProps =
    [...input.pageFiles].find(([file]) =>
      file.endsWith("/render-props.tsx")
    )?.[1] ?? ""
  for (const name of renderTakers) {
    if (!new RegExp(`<${name}\\b[^>]*?\\brender=\\{`).test(renderProps)) {
      problems.push(`${name} gets no render from a server component`)
    }
  }
  return problems
}

/** The repo's own page files, by path from apps/web/src. */
function repoPageFiles(): Map<string, string> {
  const files = new Map<string, string>()
  files.set(pageFile, readFileSync(path.join(webSrc, pageFile), "utf8"))
  for (const file of readdirSync(path.join(webSrc, featureDir))) {
    const relative = `${featureDir}/${file}`
    files.set(relative, readFileSync(path.join(webSrc, relative), "utf8"))
  }
  return files
}

const renderPropsSource = `
import { Label } from "@athene-x/ui/components/label"
export function RenderProps() {
  return (
    <>
      <Label
        htmlFor="a"
        render={<span />}
      >A</Label>
      <FieldContent render={<section />} />
      <FieldSet render={<fieldset />} />
      <InputGroup render={<span />} />
      <InputGroupAddon render={<span />} />
      <Direction direction="rtl" render={<section />} />
    </>
  )
}
`

test("serverSafeComponents lists the component files without a directive", () => {
  assert.deepEqual(serverSafeComponents(componentsDir), [
    "accordion",
    "alert",
    "aspect-ratio",
    "attachment",
    "badge",
    "breadcrumb",
    "bubble",
    "button",
    "button-group",
    "card",
    "checkbox-group",
    "description-list",
    "empty",
    "file-upload",
    "input",
    "item",
    "kbd",
    "marker",
    "message",
    "native-select",
    "navigation-menu",
    "number-field",
    "page-header",
    "pagination",
    "skeleton",
    "slider",
    "spinner",
    "textarea",
    "time-picker",
    "timeline",
    "trace",
  ])
})

test("valueExports reads every export list, without types", () => {
  assert.deepEqual(
    valueExports(
      [
        'export { FileUpload } from "@athene-x/ui/components/file-upload-client"',
        'export type { FileRejection } from "@athene-x/ui/components/file-upload-client"',
        "export {",
        "  FileUploadItem,",
        "  type FileUploadItemProps,",
        "  FileUploadList as List,",
        "}",
      ].join("\n")
    ),
    ["FileUpload", "FileUploadItem", "List"]
  )
})

test("serverPageProblems reports an export the page does not render", () => {
  assert.deepEqual(
    serverPageProblems({
      components: new Map([["badge", ["Badge", "badgeVariants"]]]),
      pageFiles: new Map([
        [
          `${featureDir}/basics.tsx`,
          'import { Badge, type BadgeProps } from "@athene-x/ui/components/badge"',
        ],
        [`${featureDir}/render-props.tsx`, renderPropsSource],
      ]),
    }),
    ["badge: badgeVariants is not rendered on /server-components"]
  )
})

test("serverPageProblems reports a use client directive anywhere in a page file", () => {
  assert.deepEqual(
    serverPageProblems({
      components: new Map(),
      pageFiles: new Map([
        [
          `${featureDir}/forms.tsx`,
          'import { Input } from "@athene-x/ui/components/input"\n\n"use client"\n',
        ],
        [`${featureDir}/render-props.tsx`, renderPropsSource],
      ]),
    }),
    [`${featureDir}/forms.tsx: has a use client directive`]
  )
})

test("serverPageProblems reports a client part that gets no render", () => {
  assert.deepEqual(
    serverPageProblems({
      components: new Map(),
      pageFiles: new Map([
        [
          `${featureDir}/render-props.tsx`,
          renderPropsSource.replace("render={<span />}", ""),
        ],
      ]),
    }),
    ["Label gets no render from a server component"]
  )
  assert.deepEqual(
    serverPageProblems({ components: new Map(), pageFiles: new Map() }),
    renderTakers.map((name) => `${name} gets no render from a server component`)
  )
})

test("the /server-components page renders every server-safe component", () => {
  const components = new Map(
    serverSafeComponents(componentsDir).map((name) => [
      name,
      valueExports(
        readFileSync(path.join(componentsDir, `${name}.tsx`), "utf8")
      ),
    ])
  )
  assert.deepEqual(
    serverPageProblems({ components, pageFiles: repoPageFiles() }),
    []
  )
})
