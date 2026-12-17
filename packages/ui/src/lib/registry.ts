// Inside the monorepo, files import each other through the package name.
// Projects that install from the shadcn registry get each file in an
// athene-x folder of their own (components/athene-x, lib/athene-x,
// hooks/athene-x), so it sits apart from their own components/ui and
// lib/utils. The registry build sets each file's target and rewrites the
// imports between files to match; `shadcn add` then swaps the leading `@/`
// for the project's own alias.
const folders = {
  components: "components/athene-x",
  lib: "lib/athene-x",
  hooks: "hooks/athene-x",
} as const

/** Rewrites `@athene-x/ui/<kind>/` imports to the installed folders. */
export function toRegistryImports(source: string): string {
  return Object.entries(folders)
    .reduce(
      (result, [kind, folder]) =>
        result.replaceAll(`@athene-x/ui/${kind}/`, `@/${folder}/`),
      source
    )
    .replaceAll(
      "@athene-x/ui/internal/icon-placeholder",
      "@/app/(create)/components/icon-placeholder"
    )
}

/** Where a package file is installed, such as `components/athene-x/button.tsx`. */
export function toRegistryTarget(file: string): string {
  const match = /^src\/(components|lib|hooks)\/([^/]+)$/.exec(file)
  if (!match) {
    throw new Error(`${file} is not in src/components, src/lib or src/hooks`)
  }
  const [, kind, name] = match
  return `${folders[kind as keyof typeof folders]}/${name}`
}
