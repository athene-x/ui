// Builds the shadcn registry that client projects install from.
//
// Source files import each other through the package name (@athene-x/ui/...),
// which the monorepo needs but client projects don't have, and `shadcn add`
// does not rewrite those imports. So after `shadcn build` this script rewrites
// them to the client aliases, and generates the `tokens` item from
// globals.css and one item per theme file, so the CSS has a single source.
//
// Env: REGISTRY_URL  base URL for registryDependencies (default http://localhost:3000/r,
//                    required on CI)
//      REGISTRY_OUT  output directory (default apps/web/public/r)
import { execFileSync } from "node:child_process"
import {
  mkdtemp,
  readdir,
  readFile,
  rm,
  mkdir,
  writeFile,
} from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

import { toRegistryImports, toRegistryTarget } from "../src/lib/registry.ts"
import { parseCss, type CssBlock } from "./parse-css.ts"

type RegistryItem = {
  name: string
  type: string
  registryDependencies?: string[]
  files?: { path: string; content?: string; type: string; target?: string }[]
  [key: string]: unknown
}

const packageDir = path.resolve(import.meta.dirname, "..")
// Each item links its dependencies by absolute URL, so a registry deployed
// with the localhost default would send every install to localhost.
if (!process.env.REGISTRY_URL && process.env.CI) {
  console.error(
    "REGISTRY_URL is not set. Set it to the public base URL, such as https://ui.example.com/r."
  )
  process.exit(1)
}
const registryUrl = process.env.REGISTRY_URL ?? "http://localhost:3000/r"
if (!process.env.REGISTRY_URL) {
  console.warn(
    `REGISTRY_URL is not set, so registryDependencies point at ${registryUrl}. Fine locally; set it when building for deployment.`
  )
}
const outDir = path.resolve(
  process.env.REGISTRY_OUT ?? path.join(packageDir, "../../apps/web/public/r")
)

function block(css: CssBlock, selector: string): CssBlock {
  const found = css[selector]
  if (!found || typeof found === "string") {
    throw new Error(`globals.css has no "${selector}" block`)
  }
  return found
}

/** `--name: value` declarations, keyed without the leading dashes. */
function variables(css: CssBlock): Record<string, string> {
  return Object.fromEntries(
    Object.entries(css)
      .filter(
        (entry): entry is [string, string] =>
          typeof entry[1] === "string" && entry[0].startsWith("--")
      )
      .map(([key, value]) => [key.slice(2), value])
  )
}

/**
 * The stylesheet's own imports, which the components also rely on
 * (animations, the data-open variants). Tailwind itself and @source are left
 * out: every client project has its own. So is @custom-variant dark: shadcn
 * adds it when the project has none, and shipping ours would add a second
 * one that replaces a project's own dark-mode strategy.
 */
function setupRules(source: string) {
  const imports = [...source.matchAll(/^@import\s+"([^"]+)";/gm)]
    .map((match) => match[1]!)
    .filter((name) => name !== "tailwindcss")
  return {
    // "shadcn/tailwind.css" comes from the shadcn package, "@a/b/c" from "@a/b".
    dependencies: imports.map((name) =>
      name
        .split("/")
        .slice(0, name.startsWith("@") ? 2 : 1)
        .join("/")
    ),
    css: Object.fromEntries(imports.map((name) => [`@import "${name}"`, {}])),
  }
}

/**
 * Theme keys a project usually sets for itself: its fonts and its radius
 * scale. shadcn overwrites @theme keys it installs, so these stay out and
 * the project's own values are kept.
 */
const projectOwnedThemeKeys = /^(font-sans|font-mono|radius-)/

/** `--name: value` declarations, keeping the leading dashes. */
function declarations(css: CssBlock): Record<string, string> {
  return Object.fromEntries(
    Object.entries(css).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && entry[0].startsWith("--")
    )
  )
}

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
    dependencies: setup.dependencies,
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
      // Defaults, not overrides: a rule outside any layer beats one inside a
      // layer, so a project's own :root and .dark values always win, wherever
      // they sit in the file.
      "@layer base": {
        ":root": declarations(block(css, ":root")),
        ".dark": declarations(block(css, ".dark")),
      },
      ...keyframes,
    },
  }
}

async function themeItems(): Promise<RegistryItem[]> {
  const themesDir = path.join(packageDir, "src/themes")
  const files = (await readdir(themesDir)).filter((file) =>
    file.endsWith(".css")
  )
  return Promise.all(
    files.map(async (file) => {
      const name = path.basename(file, ".css")
      return {
        $schema: "https://ui.shadcn.com/schema/registry-item.json",
        name: `theme-${name}`,
        type: "registry:theme",
        description: `The ${name} theme. Apply it with data-theme="${name}".`,
        registryDependencies: ["tokens"],
        css: parseCss(await readFile(path.join(themesDir, file), "utf8")),
      }
    })
  )
}

function finalize(item: RegistryItem): RegistryItem {
  return {
    ...item,
    registryDependencies: item.registryDependencies?.map(
      (name) => `${registryUrl}/${name}.json`
    ),
    files: item.files?.map((file) => ({
      ...file,
      target: toRegistryTarget(file.path),
      content: toRegistryImports(file.content ?? ""),
    })),
  }
}

const buildDir = await mkdtemp(path.join(tmpdir(), "athene-registry-build-"))
try {
  execFileSync(
    "pnpm",
    ["exec", "shadcn", "build", "registry.json", "-o", buildDir],
    {
      cwd: packageDir,
      stdio: "pipe",
    }
  )

  const built = await Promise.all(
    (await readdir(buildDir))
      .filter((file) => file !== "registry.json")
      .map(
        async (file) =>
          JSON.parse(
            await readFile(path.join(buildDir, file), "utf8")
          ) as RegistryItem
      )
  )
  const items = [...built, await tokensItem(), ...(await themeItems())].map(
    finalize
  )

  const leftover = items.filter((item) =>
    JSON.stringify(item).includes("@athene-x/ui")
  )
  if (leftover.length > 0) {
    throw new Error(
      `Unrewritten @athene-x/ui imports in: ${leftover.map((item) => item.name).join(", ")}`
    )
  }

  await rm(outDir, { recursive: true, force: true })
  await mkdir(outDir, { recursive: true })
  for (const item of items) {
    await writeFile(
      path.join(outDir, `${item.name}.json`),
      `${JSON.stringify(item, null, 2)}\n`
    )
  }
  const index = JSON.parse(
    await readFile(path.join(packageDir, "registry.json"), "utf8")
  )
  index.items = items.map(({ name, type, description }) => ({
    name,
    type,
    description,
  }))
  await writeFile(
    path.join(outDir, "registry.json"),
    `${JSON.stringify(index, null, 2)}\n`
  )

  console.log(`Registry written to ${outDir}:`)
  for (const item of items) console.log(`  ${item.name} (${item.type})`)
} finally {
  await rm(buildDir, { recursive: true, force: true })
}
