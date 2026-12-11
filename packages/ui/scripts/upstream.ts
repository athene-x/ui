export const UPSTREAM_REPO = "shadcn-ui/ui"
export const UPSTREAM_COMMIT = "c666d3cf934de461faf5ebfb24717cf06ab3bbd5"
export const UPSTREAM_PATH = "apps/v4/registry"

const IMPORT_MAP: [prefix: string, target: string][] = [
  ["@/registry/bases/base/ui/", "@athene-x/ui/components/"],
  ["@/registry/bases/base/hooks/", "@athene-x/ui/hooks/"],
  ["@/registry/bases/base/lib/", "@athene-x/ui/lib/"],
  ["@/registry/bases/base/components/", "@athene-x/ui/internal/"],
  ["@/app/(create)/components/", "@athene-x/ui/internal/"],
]

export function rewriteUpstreamImports(source: string): string {
  let result = source
  for (const [prefix, target] of IMPORT_MAP) {
    result = result.replaceAll(`"${prefix}`, `"${target}`)
  }
  return result
}

type Entry = { name: string; type: string; path: string }

function headers(): Record<string, string> {
  const token = process.env.GITHUB_TOKEN
  return {
    Accept: "application/vnd.github+json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

async function list(dir: string): Promise<Entry[]> {
  const url = `https://api.github.com/repos/${UPSTREAM_REPO}/contents/${dir}?ref=${UPSTREAM_COMMIT}`
  const response = await fetch(url, { headers: headers() })
  if (!response.ok) {
    throw new Error(`GET ${url} failed: ${response.status}`)
  }
  return (await response.json()) as Entry[]
}

export function rawUrl(from: string): string {
  return `https://raw.githubusercontent.com/${UPSTREAM_REPO}/${UPSTREAM_COMMIT}/${from}`
}

export async function upstreamFiles(): Promise<{ from: string; to: string }[]> {
  const base = `${UPSTREAM_PATH}/bases/base`
  const files: { from: string; to: string }[] = []
  const add = async (
    dir: string,
    to: string,
    keep: (name: string) => boolean = () => true
  ) => {
    for (const entry of await list(dir)) {
      if (entry.type === "file" && keep(entry.name)) {
        files.push({ from: entry.path, to: `${to}/${entry.name}` })
      }
    }
  }

  await add(
    `${base}/ui`,
    "base/ui",
    (name) => name.endsWith(".tsx") || name === "_registry.ts"
  )
  await add(`${base}/hooks`, "base/hooks")
  await add(`${base}/lib`, "base/lib")
  files.push({
    from: `${base}/components/example.tsx`,
    to: "base/components/example.tsx",
  })
  await add(`${base}/examples`, "base/examples")
  await add(
    `${UPSTREAM_PATH}/styles`,
    "styles",
    (name) => name.startsWith("style-") && name.endsWith(".css")
  )
  files.push({ from: "LICENSE.md", to: "LICENSE.md" })
  return files
}

// Examples that are not written to src/examples: they import packages outside
// our set (ai, @ai-sdk/react, streamdown, next/*, @/lib/*, @/components/*) or
// are not the example of a single component.
export const EXCLUDED_EXAMPLES = new Set([
  "aspect-ratio-example.tsx",
  "breadcrumb-example.tsx",
  "code-block-example.tsx",
  "item-example.tsx",
  "message-example.tsx",
  "message-scroller-example.tsx",
  "navigation-menu-example.tsx",
  "scroll-area-example.tsx",
  "trace-example.tsx",
  "_registry.ts",
  "demo.tsx",
  "component-example.tsx",
])
