export type CssBlock = { [key: string]: string | CssBlock }

function collapse(value: string) {
  return value.replace(/\s+/g, " ").trim()
}

/**
 * Parses the plain CSS of our token and theme files into nested blocks.
 * Strings and comments are respected. A selector or property that appears
 * twice in the same block throws, rather than silently dropping the first.
 */
export function parseCss(source: string): CssBlock {
  const root: CssBlock = {}
  const stack: CssBlock[] = [root]
  let buffer = ""
  let quote: string | null = null

  const set = (key: string, value: string | CssBlock) => {
    const target = stack.at(-1)!
    if (Object.hasOwn(target, key)) {
      throw new Error(`CSS: "${key}" appears more than once in the same block`)
    }
    target[key] = value
  }
  const flushDeclaration = () => {
    const declaration = collapse(buffer)
    buffer = ""
    const colon = declaration.indexOf(":")
    // At-rule statements (@import, @source, @custom-variant) are not tokens.
    if (!declaration || declaration.startsWith("@") || colon === -1) return
    set(declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim())
  }

  for (let index = 0; index < source.length; index++) {
    const char = source[index]!
    if (quote) {
      buffer += char
      if (char === "\\") buffer += source[++index] ?? ""
      else if (char === quote) quote = null
    } else if (char === "/" && source[index + 1] === "*") {
      const end = source.indexOf("*/", index + 2)
      if (end === -1) buffer += char
      else index = end + 1
    } else if (char === '"' || char === "'") {
      quote = char
      buffer += char
    } else if (char === "{") {
      const child: CssBlock = {}
      set(collapse(buffer), child)
      stack.push(child)
      buffer = ""
    } else if (char === ";") {
      flushDeclaration()
    } else if (char === "}") {
      flushDeclaration()
      stack.pop()
    } else {
      buffer += char
    }
  }
  return root
}

/** The nested block under `selector`; throws when there is none. */
export function block(css: CssBlock, selector: string): CssBlock {
  const found = Object.hasOwn(css, selector) ? css[selector] : undefined
  if (!found || typeof found === "string") {
    throw new Error(`globals.css has no "${selector}" block`)
  }
  return found
}

/** `--name: value` declarations, keeping the leading dashes. */
export function declarations(css: CssBlock): Record<string, string> {
  return Object.fromEntries(
    Object.entries(css).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && entry[0].startsWith("--")
    )
  )
}

/** `--name: value` declarations, keyed without the leading dashes. */
export function variables(css: CssBlock): Record<string, string> {
  return Object.fromEntries(
    Object.entries(declarations(css)).map(([key, value]) => [
      key.slice(2),
      value,
    ])
  )
}

/**
 * The stylesheet's own imports, which the components also rely on
 * (animations, the data-open variants). Tailwind itself and @source are left
 * out: every client project has its own. So is @custom-variant dark: shadcn
 * adds it when the project has none, and shipping ours would add a second
 * one that replaces a project's own dark-mode strategy.
 */
export function setupRules(source: string) {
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
