// Inside the monorepo, lib files import each other through the package name.
// Projects that install from the shadcn registry use their own aliases, and
// `shadcn add` does not rewrite these imports, so the registry build (and the
// docs snippets) rewrite them here.
const rewrites: [from: string, to: string][] = [
  ["@athene-x/ui/lib/", "@/lib/"],
  ["@athene-x/ui/hooks/", "@/hooks/"],
  ["@athene-x/ui/components/", "@/components/ui/"],
]

export function toRegistryImports(source: string): string {
  return rewrites.reduce(
    (result, [from, to]) => result.replaceAll(from, to),
    source
  )
}
