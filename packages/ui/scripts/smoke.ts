// Runs the smoke suite (vitest.smoke.config.ts) and writes its contact sheet.
//
//   node scripts/smoke.ts                 every example in every style
//   node scripts/smoke.ts <vitest args>   a part, e.g. --project smoke:nova -t "Badge/"
//
// It clears .smoke/ first. A full run (no test filter, no project and no
// file named; options such as --reporter keep it full) then checks that every
// example left a screenshot in every style and mode, so a glob that matched
// nothing, an export that was skipped or a style that did not run fails the
// run. A partial run does not check that. Either way it writes
// .smoke/index.html: a row per example, a column per style, light and dark.
import { spawnSync } from "node:child_process"
import { glob, readFile, rm, writeFile, mkdir } from "node:fs/promises"
import path from "node:path"

import {
  examplesOf,
  expectedShots,
  missingShots,
  MODES,
  OURS_GLOB,
  shotId,
  UPSTREAM_GLOB,
} from "./examples.ts"
import { STYLES } from "./styles.ts"

const packageDir = path.resolve(import.meta.dirname, "..")
const outDir = path.join(packageDir, ".smoke")
const args = process.argv.slice(2)
// What selects only part of the suite: a test name filter, a project, or a
// file. Any other option (--reporter=dot, --bail=1, written with "=") leaves
// the run full; a bare word counts as a file filter.
const partial = args.some(
  (arg) =>
    !arg.startsWith("-") ||
    /^(?:-t|--testNamePattern|--project)(?:=|$)/.test(arg)
)

await rm(outDir, { recursive: true, force: true })
await mkdir(outDir, { recursive: true })

const run = spawnSync(
  "pnpm",
  ["exec", "vitest", "run", "--config", "vitest.smoke.config.ts", ...args],
  { cwd: packageDir, stdio: "inherit" }
)

async function files(pattern: string, cwd: string): Promise<string[]> {
  const found: string[] = []
  for await (const file of glob(pattern, { cwd })) {
    found.push(file.split(path.sep).join("/"))
  }
  // oxlint-disable-next-line unicorn/no-array-sort -- a fresh array
  return found.sort()
}

// The same globs as the runner, which reads them from src/internal.
const internalDir = path.join(packageDir, "src/internal")
const examples = examplesOf(
  await files(UPSTREAM_GLOB, internalDir),
  await Promise.all(
    (await files(OURS_GLOB, internalDir)).map(async (file) => ({
      file,
      source: await readFile(path.join(internalDir, file), "utf8"),
    }))
  )
)
const shots = new Set(await files("*/*.png", outDir))

let missing: string[] = []
if (!partial) {
  missing = missingShots(expectedShots(examples, STYLES), [...shots])
  for (const shot of missing) console.error(`missing screenshot: ${shot}`)
} else {
  console.log("partial smoke run: not checked for missing screenshots")
}

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`)
const rows = examples
  .filter(({ component, example }) =>
    STYLES.some((style) =>
      MODES.some((mode) =>
        shots.has(`${style}/${shotId(component, example, mode)}.png`)
      )
    )
  )
  .map(({ component, example }) => {
    const cells = STYLES.map((style) => {
      const images = MODES.map((mode) => {
        const shot = `${style}/${shotId(component, example, mode)}.png`
        return shots.has(shot)
          ? `<a href="${escape(shot)}"><img src="${escape(shot)}" alt="${escape(`${component}/${example} ${mode} in ${style}`)}" loading="lazy"></a>`
          : `<span class="missing">no ${mode}</span>`
      })
      return `<td>${images.join("")}</td>`
    })
    return `<tr><th scope="row">${escape(`${component}/${example}`)}</th>${cells.join("")}</tr>`
  })
await writeFile(
  path.join(outDir, "index.html"),
  `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Smoke screenshots</title>
<style>
  body { font: 13px system-ui, sans-serif; margin: 16px; }
  table { border-collapse: collapse; }
  th, td { border: 1px solid #ccc; padding: 4px; vertical-align: top; }
  thead th { position: sticky; top: 0; background: #fff; }
  th[scope=row] { text-align: start; white-space: nowrap; }
  img { display: block; width: 240px; margin-block-end: 4px; }
  .missing { color: #b00; }
</style>
<h1>Smoke screenshots</h1>
<p>${shots.size} screenshots${partial ? ` (partial run: ${escape(args.join(" "))})` : ""}. Each cell: light, then dark.</p>
<table>
<thead><tr><th>Example</th>${STYLES.map((style) => `<th>${style}</th>`).join("")}</tr></thead>
<tbody>
${rows.join("\n")}
</tbody>
</table>
`
)
console.log(`contact sheet: ${path.join(outDir, "index.html")}`)

process.exit(run.status === 0 && missing.length === 0 ? 0 : 1)
