export type CssBlock = { [key: string]: string | CssBlock }

function collapse(value: string) {
  return value.replace(/\s+/g, " ").trim()
}

/**
 * Parses the plain CSS of our token and theme files into nested blocks.
 * Strings and comments are respected. A selector or property that appears
 * twice in the same block throws, rather than silently dropping the first.
 */
export function parseCss(text: string): CssBlock {
  const source = text.replace(/\/\*[\s\S]*?\*\//g, "")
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

  for (const char of source) {
    if (quote) {
      buffer += char
      if (char === quote) quote = null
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
