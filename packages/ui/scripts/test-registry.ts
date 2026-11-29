// End-to-end check of the shadcn registry: build it, install Button and a theme
// into a throwaway client project, and typecheck that project.
// Needs network (npm install), so it is not part of `pnpm check`.
import { execFileSync } from "node:child_process"
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

const packageDir = path.resolve(import.meta.dirname, "..")
const failures: string[] = []

function check(condition: boolean, message: string) {
  console.log(`${condition ? "PASS" : "FAIL"} ${message}`)
  if (!condition) failures.push(message)
}

function run(command: string, args: string[], cwd: string) {
  return execFileSync(command, args, { cwd, encoding: "utf8", stdio: "pipe" })
}

const work = await mkdtemp(path.join(tmpdir(), "athene-registry-"))
const out = path.join(work, "r")
const client = path.join(work, "client")

try {
  // Build into the temp dir so registryDependencies point at local files.
  execFileSync("node", ["scripts/build-registry.ts"], {
    cwd: packageDir,
    env: { ...process.env, REGISTRY_URL: out, REGISTRY_OUT: out },
    stdio: "pipe",
  })

  await mkdir(path.join(client, "src/app"), { recursive: true })
  await writeFile(
    path.join(client, "package.json"),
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
    path.join(client, "tsconfig.json"),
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
        paths: { "@/*": ["./src/*"] },
      },
      include: ["src"],
    })
  )
  await writeFile(
    path.join(client, "components.json"),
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
        components: "@/components",
        utils: "@/lib/utils",
        ui: "@/components/ui",
        lib: "@/lib",
        hooks: "@/hooks",
      },
    })
  )
  await writeFile(
    path.join(client, "src/app/globals.css"),
    '@import "tailwindcss";\n'
  )

  run(
    "pnpm",
    [
      "exec",
      "shadcn",
      "add",
      path.join(out, "button.json"),
      path.join(out, "theme-bold.json"),
      "--yes",
      "--cwd",
      client,
    ],
    packageDir
  )
  run("npm", ["install", "--no-audit", "--no-fund"], client)

  let typecheck = ""
  try {
    run("npx", ["tsc", "--noEmit"], client)
  } catch (error) {
    typecheck = String((error as { stdout?: string }).stdout ?? error)
  }
  check(
    typecheck === "",
    `client typechecks${typecheck ? `\n${typecheck}` : ""}`
  )

  const button = await readFile(
    path.join(client, "src/components/ui/button.tsx"),
    "utf8"
  )
  check(button.includes('from "@/lib/utils"'), "button imports @/lib/utils")
  check(!button.includes("@athene-x/ui"), "button has no @athene-x/ui imports")

  const css = await readFile(path.join(client, "src/app/globals.css"), "utf8")
  check(css.includes("--brand:"), "globals.css has the --brand token")
  check(
    css.includes("@keyframes loading-in"),
    "globals.css has loading keyframes"
  )
  check(
    css.includes('[data-theme="bold"]'),
    "globals.css has the bold theme rules"
  )
} finally {
  await rm(work, { recursive: true, force: true })
}

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed`)
  process.exit(1)
}
