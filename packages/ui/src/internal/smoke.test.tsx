// The smoke suite, one Vitest project per style (vitest.smoke.config.ts):
// every upstream example and every example of ours, in light and dark mode,
// rendered, checked by axe and photographed for the contact sheet that
// scripts/smoke.ts writes. Run it with `pnpm --filter @athene-x/ui test:smoke`.
/// <reference types="vite/client" />
import axe from "axe-core"
import type { ComponentType } from "react"
import { expect, test } from "vitest"
import { page } from "vitest/browser"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@athene-x/ui/components/avatar"
import { Button } from "@athene-x/ui/components/button"

import { exampleName, MODES, shotId } from "../../scripts/examples.ts"
import type { StyleName } from "../../scripts/styles.ts"
import { a11yExceptions } from "../examples/a11y-exceptions"
import { ownA11yExceptions } from "./own-a11y-exceptions"
import { axeViolations, render } from "./test"

// The literals must equal UPSTREAM_GLOB and OURS_GLOB (scripts/examples.ts):
// Vite reads them at build time, and scripts/smoke.test.ts compares them.
const upstream = import.meta.glob<{ default: ComponentType }>(
  "../examples/*-example.tsx",
  { eager: true }
)
const ours = import.meta.glob<Record<string, unknown>>(
  "../components/*.examples.tsx",
  { eager: true }
)

type Case = {
  component: string
  example: string
  Example: ComponentType
  /** The key of an upstream example in a11y-exceptions.ts, without mode. */
  exceptionKey?: string
}

/**
 * The exception list for a case and the key of its entry: upstream's
 * (`<Name>Light`) or ours (`<Component>/<Example> light`).
 */
function exceptionsOf(
  { component, example, exceptionKey }: Case,
  mode: "light" | "dark"
) {
  return exceptionKey
    ? {
        key: `${exceptionKey}${mode === "light" ? "Light" : "Dark"}`,
        list: a11yExceptions,
        file: "src/examples/a11y-exceptions.ts",
      }
    : {
        key: `${component}/${example} ${mode}`,
        list: ownA11yExceptions,
        file: "src/internal/own-a11y-exceptions.ts",
      }
}

const cases: Case[] = [
  ...Object.entries(upstream).map(([file, module]) => {
    const name = exampleName(file)
    return {
      component: name,
      example: `${name}Example`,
      Example: module.default,
      exceptionKey: name,
    }
  }),
  ...Object.entries(ours).flatMap(([file, module]) =>
    Object.entries(module as Record<string, unknown>).map(
      ([example, Example]) => {
        // An export that is not a component would otherwise be skipped.
        if (typeof Example !== "function") {
          throw new Error(`${file}: export ${example} is not a component`)
        }
        return {
          component: exampleName(file),
          example,
          Example: Example as ComponentType,
        }
      }
    )
  ),
]

// A glob that matches nothing would leave a green run with nothing checked.
if (Object.keys(upstream).length === 0 || Object.keys(ours).length === 0) {
  throw new Error("the smoke suite found no upstream examples or none of ours")
}

/** The finite animations running in the document. */
function runningAnimations(): Animation[] {
  return document
    .getAnimations()
    .filter(
      (animation) =>
        animation.playState === "running" &&
        animation.effect?.getTiming().iterations !== Infinity
    )
}

/**
 * Waits as Storybook's addon-a11y did before axe ran (waitForAnimations in
 * storybook/preview-api): 100ms for animations to start, then for every
 * running finite animation in the document, again for any started meanwhile,
 * for at most 5 seconds in all. Endless ones (a spinner) never finish and
 * are not waited for; an animation that sits running without progress
 * (Attachment's example has one) would otherwise hold the test forever.
 */
async function documentSettled() {
  await imagesSettled()
  const deadline = Date.now() + 5000
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve, 100))
    let left = runningAnimations()
    while (left.length > 0 && Date.now() < deadline) {
      await Promise.allSettled(left.map((animation) => animation.finished))
      left = runningAnimations()
    }
  }
  await Promise.race([
    settle(),
    new Promise((resolve) => setTimeout(resolve, 5000)),
  ])
}

/** Resolves when `image` has loaded or failed. */
function loaded(image: HTMLImageElement) {
  return image.complete
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        image.addEventListener("load", () => resolve(), { once: true })
        image.addEventListener("error", () => resolve(), { once: true })
      })
}

/**
 * Every image made with `new Image()` since the page loaded. Base UI's Avatar
 * loads its picture in such a detached image and puts the <img> in the page
 * only once it has loaded, so until then the document holds no <img> to wait
 * for, only the fallback. Wrapping the constructor lets the smoke suite wait
 * for those loads too.
 */
const detachedImages: HTMLImageElement[] = []
const NativeImage = window.Image
window.Image = new Proxy(NativeImage, {
  construct(target, args: [number?, number?]) {
    const image = new target(...args)
    detachedImages.push(image)
    return image
  },
})

/**
 * Waits, for at most 5 seconds, until every image the page is loading has
 * loaded (or failed): first the detached ones (each then needs a render to
 * reach the page), then every <img> in the document, decoded.
 */
async function imagesSettled() {
  const deadline = Date.now() + 5000
  const timeout = new Promise((resolve) =>
    setTimeout(resolve, Math.max(0, deadline - Date.now()))
  )
  const pending = detachedImages.splice(0).filter((image) => !image.complete)
  if (pending.length > 0) {
    await Promise.race([Promise.all(pending.map(loaded)), timeout])
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }
  await Promise.race([
    Promise.all(
      [...document.images].map(async (image) => {
        await loaded(image)
        await image.decode().catch(() => {})
      })
    ),
    timeout,
  ])
}

/**
 * Fails when a rule this example turns off in this style finds nothing any
 * more, so that a11y-exceptions.ts keeps only exceptions that are still
 * needed. axe runs on those rules only, over what the smoke check covers.
 * Content that settles late, such as an avatar's fallback once its image
 * fails, is waited for.
 */
async function expectExceptionsNeeded(
  key: string,
  file: string,
  rules: readonly string[]
) {
  const stale = async () => {
    axe.reset()
    const result = await axe.run(
      {
        include: document.body,
        exclude: ['[data-slot="example"] > div:not([data-slot])'],
      },
      { runOnly: { type: "rule", values: [...rules] } }
    )
    const failing = new Set(result.violations.map((violation) => violation.id))
    return rules
      .filter((rule) => !failing.has(rule))
      .map(
        (rule) =>
          `${key} in ${__ATHENE_STYLE__}: axe finds no "${rule}" problem any more; remove it from ${file} (or drop "${__ATHENE_STYLE__}" from its styles)`
      )
  }
  // A loop, not Testing Library's waitFor: that calls back again while an
  // axe run is still going, and a second run (or its axe.reset) never lets
  // the first one finish.
  const deadline = Date.now() + 2000
  let problems = await stale()
  while (problems.length > 0 && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 100))
    problems = await stale()
  }
  expect(problems).toEqual([])
}

for (const item of cases) {
  const { component, example, Example } = item
  for (const mode of MODES) {
    test(`${component}/${example} ${mode}`, async () => {
      await render(<Example />, { theme: mode })
      await documentSettled()
      const { key, list, file } = exceptionsOf(item, mode)
      const rules = (list[key] || [])
        .filter((exception) => exception.styles.includes(__ATHENE_STYLE__))
        .map((exception) => exception.rule)
      const violations = await axeViolations(document.body, rules)
      expect(
        violations.map(
          (violation) =>
            `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`
        )
      ).toEqual([])
      if (rules.length > 0) await expectExceptionsNeeded(key, file, rules)
      await shoot(
        `../../.smoke/${__ATHENE_STYLE__}/${shotId(component, example, mode)}.png`
      )
    })
  }
}

/**
 * Takes a screenshot of the whole page, saved to `path` (relative to this
 * file) when one is given, and returns it as base64. The test page is an
 * iframe as tall as the viewport, and Chromium paints nothing of it below
 * that, so the viewport is first made as tall as the content and put back
 * after.
 */
async function shoot(path?: string): Promise<string> {
  const width = window.innerWidth
  const height = window.innerHeight
  const content = Math.max(
    document.documentElement.scrollHeight,
    document.body.scrollHeight
  )
  if (content > height) {
    await page.viewport(width, content)
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }
  try {
    if (path === undefined) {
      return await page.screenshot({ save: false })
    }
    const { base64 } = await page.screenshot({ path, base64: true })
    return base64
  } finally {
    if (content > height) await page.viewport(width, height)
  }
}

/**
 * The colour of the pixel at `x`, `y` of a PNG given as base64, as
 * [r, g, b, a], and the image's height.
 */
async function pixel(base64: string, x: number, fromBottom: number) {
  const image = new Image()
  image.src = `data:image/png;base64,${base64}`
  await image.decode()
  const canvas = document.createElement("canvas")
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext("2d")!
  context.drawImage(image, 0, 0)
  const y = image.naturalHeight - 1 - fromBottom
  return {
    height: image.naturalHeight,
    rgba: [...context.getImageData(x, y, 1, 1).data],
  }
}

// A tall example is photographed whole: the part below the viewport is
// painted, not left white (it was, while the shot took the body of a page
// only as tall as the viewport).
test("screenshots paint below the viewport", async () => {
  const tall = window.innerHeight * 2
  await render(
    <div style={{ height: tall, position: "relative" }}>
      <div
        data-testid="bottom-marker"
        style={{
          position: "absolute",
          insetInline: 0,
          bottom: 0,
          height: 40,
          background: "rgb(0, 0, 0)",
        }}
      />
    </div>
  )
  const { height, rgba } = await pixel(
    await shoot(),
    100,
    // The page's own padding (p-4) sits under the marker.
    16 + 20
  )
  expect(height).toBeGreaterThan(tall)
  expect(rgba).toEqual([0, 0, 0, 255])
})

type Measured = {
  borderRadius: string
  height: string
  paddingLeft: string
  fontSize: string
  fontWeight: string
  textTransform: string
  outlineBackground: string
}

/**
 * A default and an outline Button, measured in each style at the default
 * --radius (0.625rem = 10px). Every style differs from every other in at
 * least one value. The values are computed styles, never class names:
 * Tailwind scans this file, so a class written here would be generated even
 * when the style's classes are missing.
 */
const expected: Record<StyleName, Measured> = {
  vega: {
    borderRadius: "8px",
    height: "36px",
    paddingLeft: "10px",
    fontSize: "14px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "oklch(1 0 0)",
  },
  nova: {
    borderRadius: "10px",
    height: "32px",
    paddingLeft: "10px",
    fontSize: "14px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "oklch(1 0 0)",
  },
  maia: {
    borderRadius: "26px",
    height: "36px",
    paddingLeft: "12px",
    fontSize: "14px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "oklab(0.922 0 0 / 0.3)",
  },
  lyra: {
    borderRadius: "0px",
    height: "32px",
    paddingLeft: "10px",
    fontSize: "12px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "oklch(1 0 0)",
  },
  mira: {
    borderRadius: "8px",
    height: "28px",
    paddingLeft: "8px",
    fontSize: "12px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "rgba(0, 0, 0, 0)",
  },
  luma: {
    borderRadius: "26px",
    height: "36px",
    paddingLeft: "12px",
    fontSize: "14px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "oklch(1 0 0)",
  },
  sera: {
    borderRadius: "0px",
    height: "40px",
    paddingLeft: "24px",
    fontSize: "12px",
    fontWeight: "600",
    textTransform: "uppercase",
    outlineBackground: "rgba(0, 0, 0, 0)",
  },
  rhea: {
    borderRadius: "18px",
    height: "32px",
    paddingLeft: "12px",
    fontSize: "14px",
    fontWeight: "500",
    textTransform: "none",
    outlineBackground: "oklch(1 0 0)",
  },
}

// Proves that each smoke project renders its own style (__ATHENE_STYLE__, set
// by the atheneStyle plugin). A missing style list is caught first by
// atheneStyle, which throws when test.css lacks its marker.
test("renders its own style", async () => {
  const { container } = await render(
    <div className="flex gap-2">
      <Button>Default</Button>
      <Button variant="outline">Outline</Button>
    </div>
  )
  const [solid, outline] = [...container.querySelectorAll("button")].map(
    (button) => getComputedStyle(button)
  )
  expect({
    borderRadius: solid!.borderTopLeftRadius,
    height: solid!.height,
    paddingLeft: solid!.paddingLeft,
    fontSize: solid!.fontSize,
    fontWeight: solid!.fontWeight,
    textTransform: solid!.textTransform,
    outlineBackground: outline!.backgroundColor,
  }).toEqual(expected[__ATHENE_STYLE__])
})

// An avatar whose image arrives late shows its fallback until then: Base UI
// loads the image in a detached `new Image()` and puts the <img> in the page
// only once it has loaded. axe has to run on the loaded avatar (upstream's
// light fallback fails contrast). The image is served a second late by the
// smoke-slow-image plugin (vitest.smoke.config.ts); a query string keeps the
// browser from reusing it between styles.
test("axe runs after an avatar's late image has replaced its fallback", async () => {
  await render(
    <Avatar size="lg">
      <AvatarImage
        src={`/__smoke/slow-image.svg?${Math.random()}`}
        alt="Jane Cooper"
      />
      <AvatarFallback>JC</AvatarFallback>
    </Avatar>,
    { theme: "light" }
  )
  await documentSettled()
  expect(document.querySelector('[data-slot="avatar-fallback"]')).toBeNull()
  expect(document.querySelector('[data-slot="avatar-image"]')).not.toBeNull()
  const violations = await axeViolations(document.body, [])
  expect(violations.map((violation) => violation.id)).toEqual([])
})
