// End-to-end check of the shadcn registry: build it, install components and
// a theme into throwaway client projects, and typecheck them. Each project
// starts from a bare `@import "tailwindcss"`, as a project that wasn't set up
// with `shadcn init` would, and already has its own lib/utils.ts. One installs
// by file path with `@/` imports; the other uses `~/` and installs by name
// (`@athene-x/button`) from the registry served over HTTP.
// Needs network (npm install), so it is not part of `pnpm check`.
import { execFile, execFileSync } from "node:child_process"
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises"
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
      const file = path.join(dir, path.basename(request.url ?? ""))
      response.setHeader("Content-Type", "application/json")
      response.end(await readFile(file))
    } catch {
      response.statusCode = 404
      response.end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const { port } = server.address() as AddressInfo
  return { url: `http://127.0.0.1:${port}`, close: () => server.close() }
}

/** Creates a client project whose imports start with `alias` ("@/", "~/"). */
async function createClient(dir: string, alias: string, registry?: string) {
  await mkdir(path.join(dir, "src/app"), { recursive: true })
  await mkdir(path.join(dir, "src/lib"), { recursive: true })
  await writeFile(path.join(dir, "src/lib/utils.ts"), ownUtils)
  await writeFile(
    path.join(dir, "package.json"),
    JSON.stringify({
      name: "registry-client",
      private: true,
      type: "module",
      dependencies: { next: "16.4.6", react: "19.3.1", "react-dom": "19.3.1" },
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
        paths: { [`${alias}*`]: ["./src/*"] },
      },
      include: ["src"],
    })
  )
  await writeFile(
    path.join(dir, "components.json"),
    JSON.stringify({
      $schema: "https://ui.shadcn.com/schema.json",
      style: "base-mira",
      rsc: true,
      tsx: true,
      tailwind: {
        config: "",
        css: "src/app/globals.css",
        baseColor: "neutral",
        cssVariables: true,
      },
      iconLibrary: "tabler",
      aliases: {
        components: `${alias}components`,
        utils: `${alias}lib/utils`,
        ui: `${alias}components/ui`,
        lib: `${alias}lib`,
        hooks: `${alias}hooks`,
      },
      ...(registry && {
        registries: { "@athene-x": `${registry}/{name}.json` },
      }),
    })
  )
  // The project installing by name already has a theme; the other starts bare.
  await writeFile(
    path.join(dir, "src/app/globals.css"),
    registry ? ownThemeCss : '@import "tailwindcss";\n'
  )
}

/**
 * Installs Button, AspectRatio (which pulls in the render and warn lib items
 * as well as utils) and a theme. `registry` installs them by name from that
 * URL; without it, by file path.
 */
async function checkClient(
  out: string,
  dir: string,
  alias: string,
  registry?: string
) {
  const label = `[${alias}${registry ? ", by name" : ""}]`
  await createClient(dir, alias, registry)
  const items = ["button", "aspect-ratio", "theme-bold"].map((name) =>
    registry ? `@athene-x/${name}` : path.join(out, `${name}.json`)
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
  const button = await installed("components/athene-x/button.tsx")
  const aspectRatio = await installed("components/athene-x/aspect-ratio.tsx")
  check(
    button !== "" && aspectRatio !== "",
    `${label} components are in src/components/athene-x`
  )
  check(
    (await installed("lib/athene-x/utils.ts")) !== "" &&
      (await installed("lib/athene-x/render.ts")) !== "",
    `${label} lib files are in src/lib/athene-x`
  )
  check(
    (await installed("lib/utils.ts")) === ownUtils,
    `${label} the project's own lib/utils.ts is untouched`
  )
  check(
    button.includes(`from "${alias}lib/athene-x/utils"`),
    `${label} button imports ${alias}lib/athene-x/utils`
  )
  check(
    aspectRatio.includes(`from "${alias}lib/athene-x/render"`) &&
      aspectRatio.includes(`from "${alias}lib/athene-x/warn"`),
    `${label} aspect-ratio imports ${alias}lib/athene-x/render and warn`
  )
  check(
    ![button, aspectRatio].some((source) => source.includes("@athene-x/ui")),
    `${label} components have no @athene-x/ui imports`
  )

  const css = await readFile(path.join(dir, "src/app/globals.css"), "utf8")
  check(css.includes("--brand:"), `${label} globals.css has the --brand token`)
  check(
    css.includes("@keyframes loading-in"),
    `${label} globals.css has loading keyframes`
  )
  check(
    css.includes('[data-theme="bold"]'),
    `${label} globals.css has the bold theme rules`
  )
  // What the components need beyond the tokens: animations and the
  // data-open variants.
  for (const rule of [
    '@import "tw-animate-css"',
    '@import "shadcn/tailwind.css"',
  ]) {
    check(css.includes(rule), `${label} globals.css has ${rule}`)
  }
  check(
    /@layer base\s*\{\s*:root\s*\{[^}]*--brand:/.test(css),
    `${label} token values are defaults inside @layer base`
  )
  const darkVariants = css.match(/@custom-variant dark\b[^;]*;/g) ?? []
  if (registry) {
    check(
      ownTheme.every((line) => css.includes(line)),
      `${label} the project's own theme, fonts, radius and dark mode are kept`
    )
    check(
      darkVariants.length === 1 && darkVariants[0] === ownTheme[0],
      `${label} the project's dark-mode strategy is the only one`
    )
  } else {
    // A project without one gets shadcn's class-based dark mode.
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

  await checkClient(out, path.join(work, "client"), "@/")
  await checkClient(out, path.join(work, "client-tilde"), "~/", server.url)
} finally {
  server.close()
  await rm(work, { recursive: true, force: true })
}

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed`)
  process.exit(1)
}
