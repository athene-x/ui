import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import {
  block,
  declarations,
  parseCss,
  setupRules,
  variables,
} from "./parse-css.ts"

test("parseCss returns an empty block for empty input", () => {
  assert.deepEqual(parseCss(""), {})
  assert.deepEqual(parseCss("  \n\t "), {})
  assert.deepEqual(parseCss("/* only a comment */"), {})
})

test("parseCss reads declarations with or without the last semicolon", () => {
  assert.deepEqual(parseCss("a { b: c; d: e }"), { a: { b: "c", d: "e" } })
  assert.deepEqual(parseCss("a{b:c}"), { a: { b: "c" } })
  assert.deepEqual(parseCss("a { ; ; b: c;; }"), { a: { b: "c" } })
  assert.deepEqual(parseCss("a { }"), { a: {} })
})

test("parseCss collapses whitespace in selectors and values", () => {
  assert.deepEqual(
    parseCss(`
      .a,
      .b   >  .c {
        --shadow:
          0 1px   2px red,
          0 2px 4px blue;
      }
    `),
    { ".a, .b > .c": { "--shadow": "0 1px 2px red, 0 2px 4px blue" } }
  )
})

test("parseCss splits a declaration at its first colon", () => {
  assert.deepEqual(parseCss("a { --u: url(http://x/y); b : c:d }"), {
    a: { "--u": "url(http://x/y)", b: "c:d" },
  })
  assert.deepEqual(parseCss("a:hover, b::after { c: d }"), {
    "a:hover, b::after": { c: "d" },
  })
})

test("parseCss nests blocks to any depth and keeps what follows them", () => {
  assert.deepEqual(
    parseCss(`
      @layer base {
        :root { --a: 1; .dark & { --a: 2 } --b: 3; }
        @media (width < 48rem) { :root { --a: 4 } }
      }
      .after { c: d }
    `),
    {
      "@layer base": {
        ":root": { "--a": "1", ".dark &": { "--a": "2" }, "--b": "3" },
        "@media (width < 48rem)": { ":root": { "--a": "4" } },
      },
      ".after": { c: "d" },
    }
  )
})

test("parseCss leaves out at-rule statements and text that is no declaration", () => {
  assert.deepEqual(
    parseCss(`
      @import "tailwindcss";
      @custom-variant dark (&:is(.dark *));
      @source "../**/*.tsx";
      stray;
      a { @apply b; c: d; stray }
      @import "unfinished"
    `),
    { a: { c: "d" } }
  )
})

test("parseCss drops comments, wherever they are", () => {
  assert.deepEqual(
    parseCss(`
      /* a { b: c } */
      d /* { */ { e: /* ; */ f; /* g: h; */
        /* multi
           line */ i: j }
    `),
    { d: { e: "f", i: "j" } }
  )
})

test("parseCss keeps braces, semicolons and colons inside strings", () => {
  assert.deepEqual(
    parseCss(`a { content: "x;y{z}:"; b: 'q"}' } [data-x="{;"] { c: d }`),
    {
      a: { content: '"x;y{z}:"', b: `'q"}'` },
      '[data-x="{;"]': { c: "d" },
    }
  )
})

test("parseCss keeps comment markers inside strings", () => {
  assert.deepEqual(parseCss(`a { content: "/* x */"; b: '*/'; c: d }`), {
    a: { content: '"/* x */"', b: "'*/'", c: "d" },
  })
})

test("parseCss keeps escaped quotes inside strings", () => {
  assert.deepEqual(
    parseCss(String.raw`a { content: "x\";y"; b: '\'}'; c: d }`),
    {
      a: { content: String.raw`"x\";y"`, b: String.raw`'\'}'`, c: "d" },
    }
  )
  assert.deepEqual(parseCss(String.raw`a { content: "\\"; c: d }`), {
    a: { content: String.raw`"\\"`, c: "d" },
  })
})

test("parseCss rejects a repeated key at any depth, not across blocks", () => {
  assert.throws(
    () => parseCss("a { b { c: 1; c: 2 } }"),
    /"c" appears more than once/
  )
  assert.throws(
    () => parseCss("a { b { } b { } }"),
    /"b" appears more than once/
  )
  assert.throws(
    () => parseCss("a { b: 1; b { } }"),
    /"b" appears more than once/
  )
  assert.deepEqual(parseCss("a { c: 1 } b { c: 2; a { c: 3 } }"), {
    a: { c: "1" },
    b: { c: "2", a: { c: "3" } },
  })
})

test("parseCss treats names such as constructor as plain keys", () => {
  assert.deepEqual(parseCss("constructor { toString: a; __proto__x: b }"), {
    constructor: { toString: "a", __proto__x: "b" },
  })
})

test("parseCss reads the package's token and theme files", async () => {
  const src = path.resolve(import.meta.dirname, "../src")
  const tokens = parseCss(
    await readFile(path.join(src, "styles/globals.css"), "utf8")
  )
  for (const selector of ["@theme inline", ":root", ".dark"]) {
    assert.equal(typeof tokens[selector], "object", selector)
  }
  const themes = (await readdir(path.join(src, "themes"))).filter((file) =>
    file.endsWith(".css")
  )
  assert.ok(themes.length > 0)
  for (const file of themes) {
    const css = parseCss(await readFile(path.join(src, "themes", file), "utf8"))
    assert.ok(Object.keys(css).length > 0, file)
    assert.equal(JSON.stringify(css).includes("/*"), false, file)
  }
})

const sheet = parseCss(`
  @theme inline {
    --color-brand: var(--brand);
    --font-sans: var(--font-app-sans);
    color: red;
    @keyframes spin { to { rotate: 1turn } }
  }
  :root { --brand: blue }
  --stray: 1;
`)

test("block returns the nested block of a selector", () => {
  assert.deepEqual(block(sheet, ":root"), { "--brand": "blue" })
  assert.equal(block(sheet, "@theme inline"), sheet["@theme inline"])
})

test("block throws for a missing selector or a declaration", () => {
  assert.throws(() => block(sheet, ".dark"), /no "\.dark" block/)
  assert.throws(() => block(sheet, "--stray"), /no "--stray" block/)
  assert.throws(() => block(sheet, "toString"), /no "toString" block/)
})

test("declarations keeps custom properties only, dashes included", () => {
  assert.deepEqual(declarations(block(sheet, "@theme inline")), {
    "--color-brand": "var(--brand)",
    "--font-sans": "var(--font-app-sans)",
  })
  assert.deepEqual(declarations({}), {})
  assert.deepEqual(declarations({ color: "red", a: { "--b": "1" } }), {})
})

test("variables keys custom properties without the dashes", () => {
  assert.deepEqual(variables(block(sheet, "@theme inline")), {
    "color-brand": "var(--brand)",
    "font-sans": "var(--font-app-sans)",
  })
  assert.deepEqual(variables({}), {})
  assert.deepEqual(variables({ color: "red", "--a": { "--b": "1" } }), {})
})

test("setupRules lists the stylesheet's imports, without Tailwind", () => {
  assert.deepEqual(
    setupRules(
      [
        '@import "tailwindcss";',
        '@import "tw-animate-css";',
        '@import   "shadcn/tailwind.css";',
        '@import "@scope/pkg/theme.css";',
        '@import "@scope/bare";',
        '@source "../**/*.tsx";',
        "@custom-variant dark (&:is(.dark *));",
        ':root { --a: "@import"; }',
      ].join("\n")
    ),
    {
      dependencies: ["tw-animate-css", "shadcn", "@scope/pkg", "@scope/bare"],
      css: {
        '@import "tw-animate-css"': {},
        '@import "shadcn/tailwind.css"': {},
        '@import "@scope/pkg/theme.css"': {},
        '@import "@scope/bare"': {},
      },
    }
  )
})

test("setupRules reads only double-quoted imports at the start of a line", () => {
  assert.deepEqual(
    setupRules(
      [
        "@import 'single.css';",
        '  @import "indented.css";',
        '@import url("fn.css");',
        '@import "no-semicolon.css"',
      ].join("\n")
    ),
    { dependencies: [], css: {} }
  )
  assert.deepEqual(setupRules(""), { dependencies: [], css: {} })
})

test("setupRules finds the imports of the package's globals.css", async () => {
  const source = await readFile(
    path.resolve(import.meta.dirname, "../src/styles/globals.css"),
    "utf8"
  )
  assert.equal(source.includes('@import "tailwindcss";'), true)
  const { dependencies, css } = setupRules(source)
  assert.equal(dependencies.includes("tailwindcss"), false)
  assert.equal(dependencies.length, Object.keys(css).length)
  assert.ok(dependencies.length > 0)
})
