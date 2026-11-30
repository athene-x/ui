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
 * The stylesheet's own imports and custom variants, which the components
 * also rely on (animations, data-open, a class-based dark mode). Tailwind
 * itself and @source are left out: every client project has its own.
 */
function setupRules(source: string) {
  const imports = [...source.matchAll(/^@import\s+"([^"]+)";/gm)]
    .map((match) => match[1]!)
    .filter((name) => name !== "tailwindcss")
  const variants = [...source.matchAll(/^@custom-variant\s+([^;]+);/gm)].map(
    (match) => match[1]!.trim()
  )
  return {
    // "shadcn/tailwind.css" comes from the shadcn package, "@a/b/c" from "@a/b".
    dependencies: imports.map((name) =>
      name
        .split("/")
        .slice(0, name.startsWith("@") ? 2 : 1)
        .join("/")
    ),
    css: Object.fromEntries([
      ...imports.map((name) => [`@import "${name}"`, {}]),
      ...variants.map((variant) => [`@custom-variant ${variant}`, {}]),
    ]),
  }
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
    cssVars: {
      theme: variables(theme),
      light: variables(block(css, ":root")),
      dark: variables(block(css, ".dark")),
    },
    css: { ...setup.css, ...keyframes },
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
