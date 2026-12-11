// End-to-end check of the per-style shadcn registry: build it, serve it, and
// install components by name into two throwaway client projects, then
// typecheck and inspect them. Both already have their own lib/utils.ts. One is
// bare CSS on base-nova with lucide; the other has its own theme and uses
// base-lyra with tabler, rtl and an inverted menu color.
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

interface Client {
  name: string
  alias: string
  style: string
  iconLibrary: string
  iconPackage: string
  rtl: boolean
  menuColor?: string
  css: string
}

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

/** Installs Button, Dialog and DropdownMenu by name and checks the result. */
async function checkClient(work: string, client: Client, registry: string) {
  const label = `[${client.name}]`
  const dir = path.join(work, client.name)
  await createClient(dir, client, registry)
  const items = ["button", "dialog", "dropdown-menu"].map(
    (name) => `@athene-x/${name}`
  )
  await run(
    "pnpm",
    ["exec", "shadcn", "add", ...items, "--yes", "--cwd", dir],
    packageDir
  )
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
  const names = ["button", "dialog", "dropdown-menu"]
  const sources = await Promise.all(
    names.map((name) => installed(`components/athene-x/${name}.tsx`))
  )
  const button = sources[0] ?? ""
  const dropdownMenu = sources[2] ?? ""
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
    (await installed("lib/utils.ts")) === ownUtils,
    `${label} the project's own lib/utils.ts is untouched`
  )
  if (client.rtl) {
    check(
      dropdownMenu.includes("ms-auto") && !dropdownMenu.includes("ml-auto"),
      `${label} dropdown-menu.tsx has ms-auto (rtl)`
    )
    check(
      dropdownMenu.includes('from "@tabler/icons-react"'),
      `${label} dropdown-menu.tsx imports @tabler/icons-react`
    )
    check(
      button.includes("rounded-none"),
      `${label} button.tsx has rounded-none`
    )
  } else {
    check(
      dropdownMenu.includes("ml-auto"),
      `${label} dropdown-menu.tsx has ml-auto`
    )
    check(
      dropdownMenu.includes('from "lucide-react"'),
      `${label} dropdown-menu.tsx imports lucide-react`
    )
    check(button.includes("rounded-lg"), `${label} button.tsx has rounded-lg`)
  }

  const css = await readFile(path.join(dir, "src/app/globals.css"), "utf8")
  check(
    /@layer base\s*\{\s*:root\s*\{[^}]*--primary:/.test(css),
    `${label} globals.css has --primary inside @layer base (tokens installed)`
  )
  for (const rule of [
    '@import "tw-animate-css"',
    '@import "shadcn/tailwind.css"',
  ]) {
    check(css.includes(rule), `${label} globals.css has ${rule}`)
  }
  const darkVariants = css.match(/@custom-variant dark\b[^;]*;/g) ?? []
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
    ["tw-animate-css", "shadcn"].every(
      (name) => manifest.dependencies?.[name] !== undefined
    ),
    `${label} package.json depends on tw-animate-css and shadcn`
  )
}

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
    },
    server.url
  )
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
    },
    server.url
  )
} finally {
  server.close()
  await rm(work, { recursive: true, force: true })
}

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed`)
  process.exit(1)
}
