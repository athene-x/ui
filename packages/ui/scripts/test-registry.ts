// End-to-end check of the per-style shadcn registry: build it, serve it, and
// install components by name into throwaway client projects, then typecheck
// and inspect them. Each already has its own lib/utils.ts:
//   plain-nova    bare CSS, base-nova, lucide
//   themed-lyra   its own un-layered theme, base-lyra, tabler, rtl, inverted menus
//   layered-mira  its own tokens inside @layer base, base-mira, lucide
//   radix-sera    bare CSS, radix-sera (the same files as base-sera, linked inside radix-sera/), lucide
// Needs network (npm install), so it is not part of `pnpm check`.
import { execFile, execFileSync } from "node:child_process"
import {
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
  mkdir,
} from "node:fs/promises"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import path from "node:path"

import { chromium } from "playwright"
import { transformDirection } from "shadcn/utils"

import type { RegistryItem } from "./registry-items.ts"
import { rtlFiles, rtlLeftovers } from "./rtl.ts"
import { STYLES } from "./styles.ts"

const packageDir = path.resolve(import.meta.dirname, "..")
const failures: string[] = []

function check(condition: boolean, message: string) {
  console.log(`${condition ? "PASS" : "FAIL"} ${message}`)
  if (!condition) failures.push(message)
}

// The CLI runs in a child process, so it must not block this one's event
// loop, where the registry server answers.
async function run(command: string, args: string[], cwd: string) {
  return new Promise<string>((resolve, reject) =>
    execFile(command, args, { cwd, encoding: "utf8" }, (error, stdout) =>
      error ? reject(Object.assign(error, { stdout })) : resolve(stdout)
    )
  )
}

/**
 * A project that already has its own theme: values, fonts, a radius scale
 * and a dark mode driven by an attribute instead of the .dark class.
 * Installing must keep every line of it.
 */
const ownTheme = [
  "@custom-variant dark (&:where([data-mode=dark], [data-mode=dark] *));",
  "--font-sans: var(--client-font);",
  "--radius-sm: calc(var(--radius) - 4px);",
  "--primary: red;",
]
const ownThemeCss = `@import "tailwindcss";

${ownTheme[0]}

@theme inline {
  ${ownTheme[1]}
  ${ownTheme[2]}
}

:root {
  ${ownTheme[3]}
}
`

/**
 * A project that keeps its own tokens inside @layer base, where the CLI merges
 * an item's CSS into rules with the same selector. Installing must keep each
 * of these rules exactly as written.
 */
const layeredRules = [
  ":root {\n    --primary: red;\n    --background: papayawhip;\n  }",
  ".dark {\n    --primary: blue;\n  }",
]
const layeredCss = `@import "tailwindcss";

@layer base {
  ${layeredRules[0]}
  ${layeredRules[1]}
}
`

/** A project's own shadcn-style helper, which installing must leave alone. */
const ownUtils =
  'export function cn(...names: string[]) {\n  return names.join(" ")\n}\n'

/** Serves the built registry, as the deployed docs site would. */
async function serve(dir: string) {
  const server = createServer(async (request, response) => {
    try {
      const requested = decodeURIComponent(
        new URL(request.url ?? "/", "http://localhost").pathname
      )
      const resolved = path.resolve(dir, `.${requested}`)
      const relative = path.relative(dir, resolved)
      if (relative.startsWith("..") || path.isAbsolute(relative)) {
        response.statusCode = 404
        response.end()
        return
      }
      const body = await readFile(resolved)
      response.setHeader("Content-Type", "application/json")
      response.end(body)
    } catch {
      response.statusCode = 404
      response.end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const { port } = server.address() as AddressInfo
  return { url: `http://127.0.0.1:${port}`, close: () => server.close() }
}

/** What one installed component file must contain, and must not. */
interface FileCheck {
  file: string
  has?: (string | RegExp)[]
  lacks?: (string | RegExp)[]
}

interface Client {
  name: string
  alias: string
  style: string
  iconLibrary: string
  iconPackage: string
  rtl: boolean
  menuColor?: string
  css: string
  items: string[]
  files: FileCheck[]
  /** Files under src/lib/athene-x the items must bring along. */
  lib?: string[]
  /**
   * Hooks under src/hooks/athene-x that must arrive with the items through
   * registryDependencies; they are not installed by name.
   */
  hooks?: string[]
  /** --primary and --background in the browser, light and with .dark set. */
  colors: (tokens: Tokens) => { light: string[]; dark: string[] }
}

/** The light and dark defaults of the tokens item, as built. */
type Tokens = { light: Record<string, string>; dark: Record<string, string> }

/** menuColor "inverted" turns cn-menu-target into the class `dark`. */
const invertedMenu = /[\s"]dark[\s"]/

/**
 * A file whose first statement is "use client". Upstream's button.tsx has
 * none, so buttonVariants stays callable from a server component; the hooks
 * live in button-client.tsx.
 */
const useClient = /^"use client"/

/** Creates a client project that installs from the per-style registry. */
async function createClient(dir: string, client: Client, registry: string) {
  await mkdir(path.join(dir, "src/app"), { recursive: true })
  await mkdir(path.join(dir, "src/lib"), { recursive: true })
  await writeFile(path.join(dir, "src/lib/utils.ts"), ownUtils)
  await writeFile(
    path.join(dir, "package.json"),
    JSON.stringify({
      name: "registry-client",
      private: true,
      type: "module",
      dependencies: {
        next: "16.4.6",
        react: "19.3.1",
        "react-dom": "19.3.1",
        // The CLI does not add the icon package, so the client lists it.
        [client.iconPackage]: "latest",
      },
      devDependencies: {
        "@types/node": "^26.6.11",
        "@types/react": "^19.3.3",
        "@types/react-dom": "^19.3.0",
        tailwindcss: "^4.3.5",
        typescript: "^7.0.2",
      },
    })
  )
  await writeFile(
    path.join(dir, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        lib: ["dom", "es2022"],
        jsx: "preserve",
        module: "esnext",
        moduleResolution: "bundler",
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        types: ["node"],
        paths: { [`${client.alias}*`]: ["./src/*"] },
      },
      include: ["src"],
    })
  )
  await writeFile(
    path.join(dir, "components.json"),
    JSON.stringify({
      $schema: "https://ui.shadcn.com/schema.json",
      style: client.style,
      rsc: true,
      tsx: true,
      ...(client.rtl && { rtl: true }),
      ...(client.menuColor && { menuColor: client.menuColor }),
      tailwind: {
        config: "",
        css: "src/app/globals.css",
        baseColor: "neutral",
        cssVariables: true,
      },
      iconLibrary: client.iconLibrary,
      aliases: {
        components: `${client.alias}components`,
        utils: `${client.alias}lib/utils`,
        ui: `${client.alias}components/ui`,
        lib: `${client.alias}lib`,
        hooks: `${client.alias}hooks`,
      },
      registries: { "@athene-x": `${registry}/{style}/{name}.json` },
    })
  )
  await writeFile(path.join(dir, "src/app/globals.css"), client.css)
}

/**
 * Reads --primary and --background in Chromium from the installed globals.css
 * (its imports dropped: custom properties need no Tailwind), first light,
 * then with .dark on <html>.
 */
async function computedColors(css: string) {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const style = css.replace(/^@import[^;]*;$/gm, "")
    await page.setContent(`<style>${style}</style>`)
    const read = () =>
      page.evaluate(() => {
        const computed = getComputedStyle(document.documentElement)
        return ["--primary", "--background"].map((name) =>
          computed.getPropertyValue(name).trim()
        )
      })
    const light = await read()
    await page.evaluate(() => document.documentElement.classList.add("dark"))
    return { light, dark: await read() }
  } finally {
    await browser.close()
  }
}

function matches(source: string, pattern: string | RegExp) {
  return typeof pattern === "string"
    ? source.includes(pattern)
    : pattern.test(source)
}

function count(text: string, part: string) {
  return text.split(part).length - 1
}

/** Installs the client's items by name, then one more, and checks the result. */
async function checkClient(
  work: string,
  client: Client,
  registry: string,
  tokens: Tokens
) {
  const label = `[${client.name}]`
  const dir = path.join(work, client.name)
  await createClient(dir, client, registry)
  const add = (names: string[]) =>
    run(
      "pnpm",
      [
        "exec",
        "shadcn",
        "add",
        ...names.map((name) => `@athene-x/${name}`),
        "--yes",
        "--cwd",
        dir,
      ],
      packageDir
    )
  await add(client.items)
  // A second add writes the tokens CSS again; it must merge, not duplicate.
  await add(["badge"])
  await run("npm", ["install", "--no-audit", "--no-fund"], dir)

  let typecheck = ""
  try {
    await run("npx", ["tsc", "--noEmit"], dir)
  } catch (error) {
    typecheck = String((error as { stdout?: string }).stdout ?? error)
  }
  check(
    typecheck === "",
    `${label} client typechecks${typecheck ? `\n${typecheck}` : ""}`
  )

  const installed = (file: string) =>
    readFile(path.join(dir, "src", file), "utf8").catch(() => "")
  const sources = await Promise.all(
    client.items.map((name) => installed(`components/athene-x/${name}.tsx`))
  )
  check(
    sources.every((source) => source !== ""),
    `${label} components are in src/components/athene-x`
  )
  const written: string[] = []
  for (const folder of [
    "components/athene-x",
    "lib/athene-x",
    "hooks/athene-x",
  ]) {
    const entries = await readdir(path.join(dir, "src", folder), {
      recursive: true,
    }).catch(() => [])
    for (const entry of entries) {
      if (/\.tsx?$/.test(entry)) written.push(`${folder}/${entry}`)
    }
  }
  const contents = await Promise.all(written.map(installed))
  check(
    written.length > 0 &&
      contents.every(
        (source) =>
          !source.includes("IconPlaceholder") && !/cn-[a-z]/.test(source)
      ),
    `${label} no IconPlaceholder or cn-* names in ${written.length} installed files`
  )
  check(
    contents.every((source) => !source.includes("@athene-x/ui/")),
    `${label} no installed file imports @athene-x/ui/`
  )
  for (const file of client.lib ?? []) {
    check(
      (await installed(`lib/athene-x/${file}`)) !== "",
      `${label} src/lib/athene-x/${file} is installed`
    )
  }
  for (const file of client.hooks ?? []) {
    check(
      (await installed(`hooks/athene-x/${file}`)) !== "",
      `${label} src/hooks/athene-x/${file} is installed`
    )
  }
  check(
    (await installed("lib/utils.ts")) === ownUtils,
    `${label} the project's own lib/utils.ts is untouched`
  )
  for (const { file, has = [], lacks = [] } of client.files) {
    const source = await installed(`components/athene-x/${file}.tsx`)
    for (const pattern of has) {
      check(matches(source, pattern), `${label} ${file}.tsx has ${pattern}`)
    }
    for (const pattern of lacks) {
      check(!matches(source, pattern), `${label} ${file}.tsx lacks ${pattern}`)
    }
  }

  const css = await readFile(path.join(dir, "src/app/globals.css"), "utf8")
  const layer = css.indexOf("@layer base {")
  const light = css.indexOf(":where(:root) {")
  const dark = css.indexOf(":where(.dark) {")
  check(
    layer !== -1 && layer < light && light < dark,
    `${label} globals.css has :where(:root) then :where(.dark) inside @layer base (tokens installed)`
  )
  check(
    count(css, ":where(:root) {") === 1 && count(css, ":where(.dark) {") === 1,
    `${label} a second add leaves one :where(:root) and one :where(.dark)`
  )
  const expected = client.colors(tokens)
  const actual = await computedColors(css)
  check(
    JSON.stringify(actual) === JSON.stringify(expected),
    `${label} --primary and --background are ${JSON.stringify(expected)}${
      JSON.stringify(actual) === JSON.stringify(expected)
        ? ""
        : ` (got ${JSON.stringify(actual)})`
    }`
  )
  for (const rule of [
    '@import "tw-animate-css"',
    '@import "shadcn/tailwind.css"',
  ]) {
    check(css.includes(rule), `${label} globals.css has ${rule}`)
  }
  const darkVariants = css.match(/@custom-variant dark\b[^;]*;/g) ?? []
  if (client.css === layeredCss) {
    check(
      layeredRules.every((rule) => css.includes(rule)),
      `${label} the project's own @layer base :root and .dark are kept as written`
    )
  }
  if (client.css === ownThemeCss) {
    check(
      ownTheme.every((line) => css.includes(line)),
      `${label} every line of the project's own theme is kept`
    )
    check(
      darkVariants.length === 1 && darkVariants[0] === ownTheme[0],
      `${label} the project's dark-mode strategy is the only one`
    )
  } else {
    check(
      darkVariants.length === 1 &&
        darkVariants[0] === "@custom-variant dark (&:is(.dark *));",
      `${label} globals.css has @custom-variant dark (&:is(.dark *))`
    )
  }
  const manifest = JSON.parse(
    await readFile(path.join(dir, "package.json"), "utf8")
  ) as { dependencies?: Record<string, string> }
  check(
    ["tw-animate-css", "shadcn", "@base-ui/react"].every(
      (name) => manifest.dependencies?.[name] !== undefined
    ),
    `${label} package.json depends on tw-animate-css, shadcn and @base-ui/react`
  )
}

/**
 * Every installed component, hook and lib file of an rtl project has its
 * classes converted, as far as upstream's own file of that name is.
 */
async function checkInstalledRtl(work: string, client: string) {
  const folders = [
    ["ui", "components"],
    ["hooks", "hooks"],
    ["lib", "lib"],
  ] as const
  const left: string[] = []
  let checked = 0
  for (const [kind, folder] of folders) {
    const dir = path.join(work, client, "src", folder, "athene-x")
    for (const file of await readdir(dir)) {
      if (!/\.tsx?$/.test(file)) continue
      checked++
      const source = await readFile(path.join(dir, file), "utf8")
      const names = await rtlLeftovers(kind, file, source, "lyra")
      if (names.length > 0) left.push(`${folder}/${file}: ${names.join(" ")}`)
    }
  }
  check(
    checked > 0 && left.length === 0,
    `[${client}] rtl: every class in ${checked} installed files is converted${left.length ? `\n  ${left.join("\n  ")}` : ""}`
  )
}

/** The same for the styles no client installs, from the built items. */
async function checkBuiltRtl(out: string) {
  for (const style of STYLES) {
    const dir = path.join(out, `base-${style}`)
    const left: string[] = []
    let checked = 0
    for (const name of await readdir(dir)) {
      const item = JSON.parse(
        await readFile(path.join(dir, name), "utf8")
      ) as RegistryItem
      for (const { kind, file, content } of rtlFiles(item)) {
        checked++
        const installed = await transformDirection(content, true, {
          style: `base-${style}`,
        })
        const names = await rtlLeftovers(kind, file, installed, style)
        if (names.length > 0) left.push(`${kind}/${file}: ${names.join(" ")}`)
      }
    }
    check(
      checked > 0 && left.length === 0,
      `[base-${style}] rtl: the CLI converts every class in the ${checked} built files${left.length ? `\n  ${left.join("\n  ")}` : ""}`
    )
  }
}

async function builtTokens(out: string): Promise<Tokens> {
  const item = JSON.parse(
    await readFile(path.join(out, "base-nova/tokens.json"), "utf8")
  ) as { css: Record<string, Record<string, Record<string, string>>> }
  const base = item.css["@layer base"]!
  return { light: base[":where(:root)"]!, dark: base[":where(.dark)"]! }
}

const defaults = ({ light, dark }: Tokens) => ({
  light: [light["--primary"]!, light["--background"]!],
  dark: [dark["--primary"]!, dark["--background"]!],
})

const work = await mkdtemp(path.join(tmpdir(), "athene-registry-"))
const out = path.join(work, "r")

const server = await serve(out)

try {
  // registryDependencies point at the server, as they would at the docs site.
  execFileSync("node", ["scripts/build-registry.ts"], {
    cwd: packageDir,
    env: { ...process.env, REGISTRY_URL: server.url, REGISTRY_OUT: out },
    stdio: "pipe",
  })

  const tokens = await builtTokens(out)
  await checkBuiltRtl(out)
  const items = ["button", "dialog", "dropdown-menu"]
  // Components that stay callable from a server component: no "use client".
  const serverSafe = [
    "input",
    "textarea",
    "native-select",
    "slider",
    "button-group",
    "navigation-menu",
    "breadcrumb",
    "aspect-ratio",
    "skeleton",
    "accordion",
    "alert",
    "card",
    "empty",
    "item",
    "kbd",
    "marker",
    "pagination",
    "spinner",
    "attachment",
    "bubble",
    "message",
    "trace",
    "page-header",
    "description-list",
    "timeline",
    "checkbox-group",
    "time-picker",
    "number-field",
    "file-upload",
  ]

  await checkClient(
    work,
    {
      name: "plain-nova",
      alias: "@/",
      style: "base-nova",
      iconLibrary: "lucide",
      iconPackage: "lucide-react",
      rtl: false,
      css: '@import "tailwindcss";\n',
      items,
      files: [
        {
          file: "dropdown-menu",
          has: ["ml-auto", 'from "lucide-react"'],
          lacks: [invertedMenu],
        },
        { file: "button", has: ["rounded-lg"], lacks: [useClient] },
        {
          file: "button-client",
          has: [
            useClient,
            /import \{[^}]*\bLoader2Icon\b[^}]*\} from "lucide-react"/,
          ],
        },
      ],
      lib: ["warn.ts", "refs.ts"],
      colors: defaults,
    },
    server.url,
    tokens
  )
  // search and list fetch the index through the same {style}/{name}.json URL.
  for (const command of ["search", "list"]) {
    let output = ""
    try {
      output = await run(
        "pnpm",
        [
          "exec",
          "shadcn",
          command,
          "@athene-x",
          "--cwd",
          path.join(work, "plain-nova"),
        ],
        packageDir
      )
    } catch (error) {
      output = String((error as { stdout?: string }).stdout ?? error)
    }
    check(
      output.includes("@athene-x/button") &&
        output.includes("@athene-x/tokens"),
      `[plain-nova] shadcn ${command} @athene-x lists button and tokens`
    )
  }
  await checkClient(
    work,
    {
      name: "themed-lyra",
      alias: "~/",
      style: "base-lyra",
      iconLibrary: "tabler",
      iconPackage: "@tabler/icons-react",
      rtl: true,
      menuColor: "inverted",
      css: ownThemeCss,
      items: [
        ...items,
        ...serverSafe,
        "switch",
        "input-group",
        "sidebar",
        "masked-input",
        "tag-input",
        "date-picker",
        "stepper",
        "data-table",
        "kanban",
        "gantt",
      ],
      files: [
        {
          file: "dropdown-menu",
          has: ["ms-auto", 'from "@tabler/icons-react"', invertedMenu],
          lacks: ["ml-auto"],
        },
        { file: "button", has: ["rounded-none"], lacks: [useClient] },
        ...serverSafe.map((file) => ({ file, lacks: [useClient] })),
        // cn-font-heading is the CLI's to rewrite, which it only does in a
        // JSX className.
        ...["card", "empty", "dialog", "page-header"].map((file) => ({
          file,
          has: [/(?<![\w-])font-heading\b/],
        })),
        // The CLI's icon transform keeps the object spread that follows the
        // IconPlaceholder's props, so `decorative` still hides the Spinner.
        {
          file: "spinner",
          has: [
            /<IconLoader\b[^>]*\{\.\.\.props\}\s*\{\.\.\.\(decorative && \{/,
            /"aria-hidden": true/,
          ],
        },
        // The thumb's size and travel reach the installed file through cn()
        // even with the CLI's rtl transform.
        {
          file: "switch",
          has: [
            useClient,
            "size-5",
            "rtl:data-checked:-translate-x-[calc(100%-2px)]",
          ],
          lacks: [/cn-switch/],
        },
        {
          file: "masked-input",
          has: [useClient, "rtl:text-right", "[unicode-bidi:plaintext]"],
          lacks: ['dir="ltr"'],
        },
        // The chips' rules reach the installed file with the sides the rtl
        // transform writes, and our own slots; the X is the client's icon.
        {
          file: "tag-input",
          has: [
            useClient,
            "has-data-[slot=tag-input-remove]:pe-0",
            "-ms-1",
            /import \{[^}]*\bIconX\b[^}]*\} from "@tabler\/icons-react"/,
          ],
          lacks: [
            /cn-tag-input/,
            "-ml-1",
            "pr-0",
            /icon-placeholder|IconPlaceholder/,
          ],
        },
        // The icons are the client's own icon library's, and the room for the
        // clear button reaches the installed file with the rtl twin kept.
        {
          file: "date-picker",
          has: [
            useClient,
            /import \{[^}]*\bIconCalendar\b[^}]*\} from "@tabler\/icons-react"/,
            "rtl:has-data-[icon=inline-start]:pl-8",
          ],
          lacks: [/icon-placeholder|IconPlaceholder/],
        },
        // The upload arrow is the client's own icon library's. The drop zone
        // is the client part; the file that lists items has no directive.
        {
          file: "file-upload-client",
          has: [
            useClient,
            /import \{[^}]*\bIconArrowUp\b[^}]*\} from "@tabler\/icons-react"/,
          ],
          lacks: [/icon-placeholder|IconPlaceholder/],
        },
        // The step icons are the client's own icon library's, and the rules
        // reach the installed file as the style's classes.
        {
          file: "stepper",
          has: [
            useClient,
            /import \{[^}]*\bIconCheck\b[^}]*\} from "@tabler\/icons-react"/,
          ],
          lacks: [/cn-stepper/, /icon-placeholder|IconPlaceholder/],
        },
        // The sort icons are the client's own icon library's, and the frame's
        // corner reaches the installed file as the style's classes.
        {
          file: "data-table",
          has: [useClient, "IconArrowUp"],
          lacks: [/cn-data-table/, /icon-placeholder|IconPlaceholder/],
        },
        // dnd-kit is installed with the item, and the column, title and card
        // looks reach the installed file as the style's classes.
        {
          file: "kanban",
          has: [useClient, "@dnd-kit/react"],
          lacks: [/cn-kanban/],
        },
        // The frame and bar corners reach the installed file as the style's
        // classes, and the clipped-edge chevrons are the client's own icons.
        {
          file: "gantt",
          has: [useClient, "IconChevronLeft"],
          lacks: [/cn-gantt/, /icon-placeholder|IconPlaceholder/],
        },
        // The clock is the client's own icon library's.
        {
          file: "time-picker",
          has: [
            /import \{[^}]*\bIconClock\b[^}]*\} from "@tabler\/icons-react"/,
          ],
          lacks: [/icon-placeholder|IconPlaceholder/],
        },
        // The stepper icons are the client's own icon library's.
        {
          file: "number-field",
          has: [
            /import \{[^}]*\bIconMinus\b[^}]*\} from "@tabler\/icons-react"/,
            /import \{[^}]*\bIconPlus\b[^}]*\} from "@tabler\/icons-react"/,
          ],
          lacks: [/icon-placeholder|IconPlaceholder/],
        },
        {
          file: "button-client",
          has: [
            useClient,
            /import \{[^}]*\bIconLoader\b[^}]*\} from "@tabler\/icons-react"/,
          ],
        },
      ],
      lib: ["warn.ts", "refs.ts", "mask.ts", "file-size.ts", "gantt.ts"],
      hooks: ["use-enclosing-field.ts"],
      // Its un-layered :root sets --primary for light and dark alike.
      colors: (defaultTokens) => ({
        light: ["red", defaultTokens.light["--background"]!],
        dark: ["red", defaultTokens.dark["--background"]!],
      }),
    },
    server.url,
    tokens
  )
  await checkInstalledRtl(work, "themed-lyra")
  await checkClient(
    work,
    {
      name: "layered-mira",
      alias: "@/",
      style: "base-mira",
      iconLibrary: "lucide",
      iconPackage: "lucide-react",
      rtl: false,
      css: layeredCss,
      items,
      files: [
        {
          file: "button",
          has: ["rounded-md", "text-xs/relaxed"],
          lacks: [useClient],
        },
      ],
      // Its :root and .dark beat the :where() defaults in the same layer;
      // it sets no dark background, so its light one stays.
      colors: () => ({
        light: ["red", "papayawhip"],
        dark: ["blue", "papayawhip"],
      }),
    },
    server.url,
    tokens
  )
  await checkClient(
    work,
    {
      name: "radix-sera",
      alias: "@/",
      style: "radix-sera",
      iconLibrary: "lucide",
      iconPackage: "lucide-react",
      rtl: false,
      css: '@import "tailwindcss";\n',
      items: ["button"],
      files: [
        {
          file: "button",
          has: [
            'from "@base-ui/react/button"',
            "rounded-none",
            "uppercase",
            "tracking-widest",
          ],
          lacks: [useClient],
        },
        // Installing button alone brings its client part.
        { file: "button-client", has: [useClient] },
      ],
      colors: defaults,
    },
    server.url,
    tokens
  )
} finally {
  server.close()
  await rm(work, { recursive: true, force: true })
}

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed`)
  process.exit(1)
}
