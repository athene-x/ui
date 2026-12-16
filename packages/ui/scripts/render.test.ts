import assert from "node:assert/strict"
import { test } from "node:test"

import { createElement } from "react"
import type * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"

import {
  renderElement,
  resolveRender,
  type RenderProp,
} from "../src/lib/render.ts"

type AnyProps = Record<string, unknown>

function propsOf(element: { props: unknown }) {
  return element.props as AnyProps
}

// Typed loosely: the tests pass props that only some elements take.
function anchor(props: AnyProps = {}) {
  return createElement("a", props) as NonNullable<RenderProp["render"]>
}

/** The part's own element, as a part writes it in JSX. */
function part(tag: string, props: AnyProps) {
  return createElement(tag, props)
}

function Link(props: AnyProps) {
  return createElement("a", props)
}

function mergedClassName(partName?: string, own?: string) {
  return propsOf(
    renderElement(
      createElement("a", { className: own }),
      part("div", { className: partName })
    )
  ).className
}

function mergedStyle(partStyle?: AnyProps, own?: AnyProps) {
  return propsOf(
    renderElement(
      createElement("a", { style: own }),
      part("div", { style: partStyle })
    )
  ).style
}

function onPart() {}
function onOwn() {}

test("renderElement renders the default element without a render prop", () => {
  const own = part("span", { id: "a", className: "x", children: "hi" })
  const element = renderElement(undefined, own)
  assert.equal(element, own)
  assert.equal(element.type, "span")
  assert.deepEqual(propsOf(element), {
    id: "a",
    className: "x",
    children: "hi",
  })
})

test("renderElement ignores a render value that is not an element", () => {
  for (const render of [null, false, "a", { type: "a" }]) {
    const element = renderElement(render as never, part("div", { id: "a" }))
    assert.equal(element.type, "div")
    assert.deepEqual(propsOf(element), { id: "a" })
  }
})

test("renderElement keeps the render element's type, key and own props", () => {
  const render = createElement(Link, {
    key: "k",
    href: "/own",
    id: "own",
    "aria-label": "Own",
  })
  const element = renderElement(
    render,
    part("div", { id: "part", href: "/part", title: "Part" })
  )
  assert.equal(element.type, Link)
  assert.equal(element.key, "k")
  const props = propsOf(element)
  assert.equal(props.id, "own")
  assert.equal(props.href, "/own")
  assert.equal(props["aria-label"], "Own")
  assert.equal(props.title, "Part")
})

test("renderElement merges class names, with the render element's last", () => {
  const merged = mergedClassName
  assert.equal(merged("part", "own"), "part own")
  assert.equal(merged("part", undefined), "part")
  assert.equal(merged(undefined, "own"), "own")
  assert.equal(merged(undefined, undefined), "")
  // Conflicting utilities resolve in the render element's favour.
  assert.equal(merged("p-2 text-sm", "p-4"), "text-sm p-4")
})

test("renderElement merges styles, with the render element's winning", () => {
  const merged = mergedStyle
  assert.deepEqual(
    merged({ color: "red", top: 1 }, { color: "blue", left: 2 }),
    {
      color: "blue",
      top: 1,
      left: 2,
    }
  )
  assert.deepEqual(merged({ color: "red" }, undefined), { color: "red" })
  assert.deepEqual(merged(undefined, { color: "blue" }), { color: "blue" })
  assert.equal(merged(undefined, undefined), undefined)
})

test("renderElement does not change the styles it was given", () => {
  const partStyle = { color: "red" }
  const own = { left: 2 }
  renderElement(
    createElement("a", { style: own }),
    part("div", { style: partStyle })
  )
  assert.deepEqual(partStyle, { color: "red" })
  assert.deepEqual(own, { left: 2 })
})

test("renderElement keeps the render element's children when it has any", () => {
  const withOwn = renderElement(
    createElement("a", null, "own"),
    part("div", { children: "part" })
  )
  assert.equal(propsOf(withOwn).children, "own")
  const without = renderElement(
    createElement("a"),
    part("div", { children: "part" })
  )
  assert.equal(propsOf(without).children, "part")
})

test("renderElement does not merge event handlers", () => {
  const element = renderElement(
    anchor({ onClick: onOwn }),
    part("div", { onClick: onPart, onFocus: onPart })
  )
  assert.equal(propsOf(element).onClick, onOwn)
  assert.equal(propsOf(element).onFocus, onPart)
})

test("renderElement keeps the part's ref, and the render element's wins", () => {
  const partRef = { current: null }
  const ownRef = { current: null }
  const element = part("div", { ref: partRef })
  assert.equal(propsOf(renderElement(undefined, element)).ref, partRef)
  assert.equal(propsOf(renderElement(anchor(), element)).ref, partRef)
  assert.equal(
    propsOf(renderElement(anchor({ ref: ownRef }), element)).ref,
    ownRef
  )
})

test("renderElement never passes render on", () => {
  const element = renderElement(
    createElement("a", { href: "/", className: "own p-8" }),
    part("div", {
      "data-slot": "card",
      id: "a",
      children: "hi",
      className: "rounded p-2 mine",
    })
  )
  assert.equal(element.type, "a")
  assert.deepEqual(propsOf(element), {
    "data-slot": "card",
    id: "a",
    children: "hi",
    href: "/",
    className: "rounded mine own p-8",
    style: undefined,
  })
})

test("renderElement lets the render element's data-slot win", () => {
  const render = anchor({ "data-slot": "link" })
  const element = part("div", { "data-slot": "card" })
  assert.equal(propsOf(renderElement(render, element))["data-slot"], "link")
})

test("renderElement output renders to HTML on the server", () => {
  assert.equal(
    renderToStaticMarkup(
      renderElement(
        undefined,
        part("h3", {
          "data-slot": "card-title",
          style: { color: "red" },
          className: "font-medium mt-2",
          children: "Title",
        })
      )
    ),
    '<h3 data-slot="card-title" style="color:red" class="font-medium mt-2">Title</h3>'
  )
  assert.equal(
    renderToStaticMarkup(
      renderElement(
        createElement("a", { href: "/", style: { top: 0 } }),
        part("div", {
          "data-slot": "item",
          style: { color: "red" },
          children: "Home",
          className: "px-2",
        })
      )
    ),
    '<a href="/" style="color:red;top:0" data-slot="item" class="px-2">Home</a>'
  )
})

/**
 * An element as it reaches a client part when a server component passes it
 * as `render`: a lazy reference that Flight has already resolved.
 */
function lazyOf(element: React.ReactElement) {
  return {
    $$typeof: Symbol.for("react.lazy"),
    _payload: { status: "fulfilled", value: element },
    _init: (payload: { value: React.ReactElement }) => payload.value,
  } as unknown as NonNullable<RenderProp["render"]>
}

test("renderElement renders a lazy render element from a server component as that element", () => {
  const html = renderToStaticMarkup(
    renderElement(
      lazyOf(createElement("div", { className: "own" })),
      part("main", {
        "data-slot": "sidebar-inset",
        className: "part",
        children: "Body",
      })
    )
  )
  assert.equal(
    html,
    '<div class="part own" data-slot="sidebar-inset">Body</div>'
  )
})

test("resolveRender returns elements and missing values as they are", () => {
  const element = createElement("span", { id: "own" })
  assert.equal(resolveRender(element), element)
  assert.equal(resolveRender(undefined), undefined)
  assert.equal(resolveRender(null), null)
  const resolved = resolveRender(lazyOf(element))
  assert.equal(resolved?.type, "span")
  assert.equal(propsOf(resolved!).id, "own")
})
