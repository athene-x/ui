// Builds the shadcn registry that client projects install from, once per
// shadcn style (base-<style>/ and an identical radix-<style>/).
//
// Source files import each other through the package name (@athene-x/ui/...),
// which the monorepo needs but client projects don't have, and `shadcn add`
// does not rewrite those imports. So for each style this script resolves the
// cn-* style classes into the sources (styleSource), runs `shadcn build`, then
// rewrites the imports to the client aliases and generates the `tokens` item
// from globals.css, so the CSS has a single source.
//
// Env: REGISTRY_URL  base URL for registryDependencies (default http://localhost:3000/r,
//                    required on CI)
//      REGISTRY_OUT  output directory (default apps/web/public/r)
import { execFile } from "node:child_process"
import {
  cp,
  mkdtemp,
  readdir,
  readFile,
  rm,
  mkdir,
  writeFile,
} from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { promisify } from "node:util"

import { toRegistryImports, toRegistryTarget } from "../src/lib/registry.ts"
import { formatSource } from "./format.ts"
import {
  block,
  declarations,
  parseCss,
  setupRules,
  variables,
} from "./parse-css.ts"
import { loadRegistryItems, type RegistryItem } from "./registry-items.ts"
import {
  CLI_NAMES,
  loadStyleMap,
  STYLES,
  styleSource,
  type StyleName,
} from "./style.ts"

const run = promisify(execFile)
const packageDir = path.resolve(import.meta.dirname, "..")
const shadcnBin = path.join(packageDir, "node_modules/.bin/shadcn")

/**
 * Theme keys a project usually sets for itself: its fonts and its radius
 * scale. shadcn overwrites @theme keys it installs, so these stay out and
 * the project's own values are kept. --font-heading stays in: the CLI keeps
 * the cn-font-heading class (as font-heading) only when the installed items
 * define it or the project's CSS already does, so leaving it out would strip
 * the heading font from every title in a project without one.
 */
const projectOwnedThemeKeys = /^(font-sans|font-mono|radius-)/

async function tokensItem(): Promise<RegistryItem> {
  const source = await readFile(
    path.join(packageDir, "src/styles/globals.css"),
    "utf8"
  )
  const css = parseCss(source)
  const setup = setupRules(source)
  const theme = block(css, "@theme inline")
  const keyframes = Object.fromEntries(
    Object.entries(theme).filter(([key]) => key.startsWith("@keyframes"))
  )
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: "tokens",
    type: "registry:style",
    description:
      "Design tokens, fonts and animations shared by every component.",
    // These stand in for shadcn's style index for clients that never ran `shadcn init`.
    dependencies: [
      ...new Set([
        "@base-ui/react",
        "class-variance-authority",
        ...(setup.dependencies ?? []),
      ]),
    ],
    // Only the class names (--color-brand: var(--brand), ...). The values go
    // in @layer base below.
    cssVars: {
      theme: Object.fromEntries(
        Object.entries(variables(theme)).filter(
          ([key]) => !projectOwnedThemeKeys.test(key)
        )
      ),
    },
    css: {
      ...setup.css,
      // Defaults, not overrides, so a project's own :root and .dark values
      // always win. A rule outside any layer beats one inside a layer. Inside
      // @layer base, the CLI merges into a rule with the same selector and
      // replaces its declarations, so ours use :where(), which never matches
      // a project's selector and has zero specificity. The two :where() rules
      // tie, so .dark comes after :root to win in dark mode.
      "@layer base": {
        ":where(:root)": declarations(block(css, ":root")),
        ":where(.dark)": declarations(block(css, ".dark")),
      },
      ...keyframes,
    },
  }
}

/**
 * Formats the item's .ts and .tsx files with the repo's oxfmt config, as
 * shadcn formats the files it publishes. transformStyle inlines each style's
 * classes into one long line and leaves them in the order it found them.
 */
async function formatted(item: RegistryItem): Promise<RegistryItem> {
  if (!item.files) return item
  return {
    ...item,
    files: await Promise.all(
      item.files.map(async (file) =>
        /\.tsx?$/.test(file.path) && file.content !== undefined
          ? {
              ...file,
              content: await formatSource(
                path.basename(file.path),
                file.content
              ),
            }
          : file
      )
    ),
  }
}

/**
 * The CLI turns cn-font-heading into font-heading only in a JSX `className`
 * attribute. A part rendered through `renderElement` passes its classes as a
 * `className: cn(…)` property, which would reach the project with the name in
 * it and no heading font, so those are resolved here. --font-heading is
 * defined: every UI item installs the tokens.
 */
function resolveHeadingFont(source: string): string {
  return source.replace(
    /(\bclassName:\s*cn\(\s*"[^"]*?)\bcn-font-heading\b/g,
    "$1font-heading"
  )
}

function finalize(
  item: RegistryItem,
  registryUrl: string,
  style: StyleName
): RegistryItem {
  return {
    ...item,
    registryDependencies: item.registryDependencies?.map((name) =>
      name.startsWith("http")
        ? name
        : `${registryUrl}/base-${style}/${name}.json`
    ),
    files: item.files?.map((file) => ({
      ...file,
      target: toRegistryTarget(file.path),
      content: resolveHeadingFont(toRegistryImports(file.content ?? "")),
    })),
  }
}

/**
 * The cn-* names a built item may still hold. The CLI resolves CLI_NAMES at
 * install and strips any other cn-* name without a word, so a name missing
 * here would leave an empty class in a client project. The rest sit outside
 * className and cva, where transformStyle does not reach; each was confirmed
 * in shadcn's published JSON for the same item
 * (https://ui.shadcn.com/r/styles/base-<style>/<item>.json), which keeps it
 * too.
 */
export const LEFTOVER_NAMES: ReadonlySet<string> = new Set([
  ...CLI_NAMES,
  // calendar.json
  "cn-calendar-caption",
  "cn-calendar-caption-label",
  "cn-calendar-dropdown-root",
  // input-otp.json
  "cn-input-otp",
  // sonner.json
  "cn-toast",
])

/** The cn-* names in a built item that the build should have resolved. */
export function unresolvedNames(item: RegistryItem): string[] {
  const names =
    JSON.stringify(item).match(/(?<![\w-])cn-[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? []
  return [...new Set(names)].filter((name) => !LEFTOVER_NAMES.has(name))
}

/**
 * Names the build writes itself into every style folder: the tokens item and
 * the registry.json index. An item with one of these names would overwrite it.
 */
export const RESERVED_NAMES: ReadonlySet<string> = new Set([
  "tokens",
  "registry",
])

export function checkReservedNames(items: RegistryItem[]): void {
  const taken = items.filter((item) => RESERVED_NAMES.has(item.name))
  if (taken.length > 0) {
    throw new Error(
      `${taken.map((item) => item.name).join(", ")}: the build writes an item with this name itself; rename the one in registry.json or upstream`
    )
  }
}

/** Builds one style's items into `<outDir>/base-<style>` and `radix-<style>`. */
export async function buildStyle(
  style: StyleName,
  items: RegistryItem[],
  outDir: string
): Promise<void> {
  checkReservedNames(items)
  const registryUrl = process.env.REGISTRY_URL ?? "http://localhost:3000/r"
  const root = await mkdtemp(path.join(tmpdir(), `athene-registry-${style}-`))
  try {
    const styleMap = await loadStyleMap(style)
    for (const folder of ["components", "hooks", "lib"]) {
      const from = path.join(packageDir, "src", folder)
      const to = path.join(root, "src", folder)
      await cp(from, to, { recursive: true })
      for (const file of await readdir(to)) {
        if (!file.endsWith(".tsx")) continue
        const target = path.join(to, file)
        await writeFile(
          target,
          await styleSource(await readFile(target, "utf8"), styleMap)
        )
      }
    }
    await cp(
      path.join(packageDir, "components.json"),
      path.join(root, "components.json")
    )
    // Every UI item installs the tokens it relies on, so a project that never
    // ran `shadcn init` still gets them.
    const withTokens = items.map((item) =>
      item.type === "registry:ui"
        ? {
            ...item,
            registryDependencies: [
              ...(item.registryDependencies ?? []),
              "tokens",
            ],
          }
        : item
    )
    await writeFile(
      path.join(root, "registry.json"),
      JSON.stringify({
        $schema: "https://ui.shadcn.com/schema/registry.json",
        name: "athene-x",
        homepage: "https://github.com/athene-x/ui",
        items: withTokens,
      })
    )
    const builtDir = path.join(root, "out")
    await run(shadcnBin, ["build", "registry.json", "-o", builtDir], {
      cwd: root,
    })

    const built = await Promise.all(
      (await readdir(builtDir))
        .filter((file) => file !== "registry.json")
        .map(
          async (file) =>
            JSON.parse(
              await readFile(path.join(builtDir, file), "utf8")
            ) as RegistryItem
        )
    )
    const finished = await Promise.all(
      [...built, await tokensItem()].map((item) =>
        formatted(finalize(item, registryUrl, style))
      )
    )

    const leftover = finished.filter((item) =>
      JSON.stringify(item).includes("@athene-x/ui")
    )
    if (leftover.length > 0) {
      throw new Error(
        `Unrewritten @athene-x/ui imports in: ${leftover.map((item) => item.name).join(", ")}`
      )
    }
    for (const item of finished) {
      const names = unresolvedNames(item)
      if (names.length > 0) {
        throw new Error(
          `${item.name} (${style}) still has the unresolved style name(s) ${names.join(", ")}`
        )
      }
    }

    for (const base of ["base", "radix"]) {
      const dir = path.join(outDir, `${base}-${style}`)
      await mkdir(dir, { recursive: true })
      for (const item of finished) {
        await writeFile(
          path.join(dir, `${item.name}.json`),
          `${JSON.stringify(item, null, 2)}\n`
        )
      }
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

/**
 * Waits for every build to finish, so each one cleans its own temp dir, then
 * throws one error naming every style that failed.
 */
export async function settleBuilds(
  styles: readonly string[],
  builds: Promise<unknown>[]
): Promise<void> {
  const results = await Promise.allSettled(builds)
  const failures = results.flatMap((result, index) =>
    result.status === "rejected"
      ? [
          `${styles[index]}: ${result.reason instanceof Error ? result.reason.message : String(result.reason)}`,
        ]
      : []
  )
  if (failures.length > 0) {
    throw new Error(`Registry build failed for:\n${failures.join("\n")}`)
  }
}

if (import.meta.main) {
  // Each item links its dependencies by absolute URL, so a registry deployed
  // with the localhost default would send every install to localhost.
  if (!process.env.REGISTRY_URL && process.env.CI) {
    console.error(
      "REGISTRY_URL is not set. Set it to the public base URL, such as https://ui.example.com/r."
    )
    process.exit(1)
  }
  if (!process.env.REGISTRY_URL) {
    console.warn(
      "REGISTRY_URL is not set, so registryDependencies point at http://localhost:3000/r. Fine locally; set it when building for deployment."
    )
  }
  const outDir = path.resolve(
    process.env.REGISTRY_OUT ?? path.join(packageDir, "../../apps/web/public/r")
  )
  const items = await loadRegistryItems()

  await rm(outDir, { recursive: true, force: true })
  await mkdir(outDir, { recursive: true })
  await settleBuilds(
    STYLES,
    STYLES.map((style) => buildStyle(style, items, outDir))
  )

  const tokens = await tokensItem()
  const index = JSON.parse(
    await readFile(path.join(packageDir, "registry.json"), "utf8")
  )
  index.items = [...items, tokens].map(({ name, type, description }) => ({
    name,
    type,
    description,
  }))
  // `shadcn search` and `shadcn list` fetch the index as the item named
  // "registry", through the same {style}/{name}.json URL as every item.
  for (const folder of [
    "",
    ...STYLES.flatMap((style) => [`base-${style}`, `radix-${style}`]),
  ]) {
    await writeFile(
      path.join(outDir, folder, "registry.json"),
      `${JSON.stringify(index, null, 2)}\n`
    )
  }
  console.log(
    `Registry written to ${outDir}: ${STYLES.length * 2} folders, ${index.items.length} items each`
  )
}
