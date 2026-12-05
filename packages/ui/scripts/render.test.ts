import assert from "node:assert/strict"
import { test } from "node:test"

import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"

import {
  renderElement,
  renderPart,
  type PartProps,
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

function partProps(props: AnyProps) {
  return props as PartProps<"div">
}

function Link(props: AnyProps) {
  return createElement("a", props)
}

function mergedClassName(part?: string, own?: string) {
  return propsOf(
    renderElement(createElement("a", { className: own }), "div", {
      className: part,
    })
  ).className
}

function mergedStyle(part?: AnyProps, own?: AnyProps) {
  return propsOf(
    renderElement(createElement("a", { style: own }), "div", { style: part })
  ).style
}

function onPart() {}
function onOwn() {}

test("renderElement renders the default element without a render prop", () => {
  const element = renderElement(undefined, "span", {
    id: "a",
    className: "x",
    children: "hi",
  })
  assert.equal(element.type, "span")
  assert.deepEqual(propsOf(element), {
    id: "a",
    className: "x",
    children: "hi",
  })
})

test("renderElement ignores a render value that is not an element", () => {
  for (const render of [null, false, "a", { type: "a" }]) {
    const element = renderElement(render as never, "div", { id: "a" })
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
  const element = renderElement(render, "div", {
    id: "part",
    href: "/part",
    title: "Part",
  })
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
  const part = { color: "red" }
  const own = { left: 2 }
  renderElement(createElement("a", { style: own }), "div", { style: part })
  assert.deepEqual(part, { color: "red" })
  assert.deepEqual(own, { left: 2 })
})

test("renderElement keeps the render element's children when it has any", () => {
  const withOwn = renderElement(createElement("a", null, "own"), "div", {
    children: "part",
  })
  assert.equal(propsOf(withOwn).children, "own")
  const without = renderElement(createElement("a"), "div", { children: "part" })
  assert.equal(propsOf(without).children, "part")
})

test("renderElement does not merge event handlers", () => {
  const element = renderElement(anchor({ onClick: onOwn }), "div", {
    onClick: onPart,
    onFocus: onPart,
  })
  assert.equal(propsOf(element).onClick, onOwn)
  assert.equal(propsOf(element).onFocus, onPart)
})

test("renderPart renders a div with the slot and base classes", () => {
  const element = renderPart(
    partProps({ id: "a", children: "hi" }),
    "card",
    "rounded p-2"
  )
  assert.equal(element.type, "div")
  assert.deepEqual(propsOf(element), {
    "data-slot": "card",
    id: "a",
    children: "hi",
    className: "rounded p-2",
  })
})

test("renderPart renders the default element it is given", () => {
  assert.equal(renderPart({}, "title", "", "h3").type, "h3")
  assert.equal(propsOf(renderPart({}, "title", "", "h3")).className, "")
})

test("renderPart puts className after the base classes", () => {
  const element = renderPart({ className: "p-4 mt-2" }, "card", "rounded p-2")
  assert.equal(propsOf(element).className, "rounded p-4 mt-2")
})

test("renderPart lets a data-slot prop replace the part's slot", () => {
  const props = partProps({ "data-slot": "mine" })
  assert.equal(propsOf(renderPart(props, "card", ""))["data-slot"], "mine")
})

test("renderPart with render keeps that element and never passes render on", () => {
  const element = renderPart(
    {
      render: createElement("a", { href: "/", className: "own p-8" }),
      className: "mine",
      id: "a",
      children: "hi",
    },
    "card",
    "rounded p-2"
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
  assert.equal("render" in propsOf(renderPart({}, "card", "")), false)
})

test("renderPart lets the render element's data-slot win", () => {
  const render = anchor({ "data-slot": "link" })
  assert.equal(propsOf(renderPart({ render }, "card", ""))["data-slot"], "link")
})

test("renderPart output renders to HTML on the server", () => {
  assert.equal(
    renderToStaticMarkup(
      renderPart(
        { className: "mt-2", style: { color: "red" }, children: "Title" },
        "card-title",
        "font-medium",
        "h3"
      )
    ),
    '<h3 data-slot="card-title" style="color:red" class="font-medium mt-2">Title</h3>'
  )
  assert.equal(
    renderToStaticMarkup(
      renderPart(
        {
          render: createElement("a", { href: "/", style: { top: 0 } }),
          style: { color: "red" },
          children: "Home",
        },
        "item",
        "px-2"
      )
    ),
    '<a href="/" style="color:red;top:0" data-slot="item" class="px-2">Home</a>'
  )
})
