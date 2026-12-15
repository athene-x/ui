"use client"

import { catalog } from "@/features/gallery/catalog"
import { galleryExamples } from "@/features/gallery/names"

function scrolls(overflow: string): boolean {
  return overflow === "auto" || overflow === "scroll"
}

/** The nearest ancestors of `element` that scroll their own content. */
function scrollingAncestors(element: Element): HTMLElement[] {
  const found: HTMLElement[] = []
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (node === document.body || node === document.documentElement) break
    const { overflowY, overflowX } = getComputedStyle(node)
    if (
      (scrolls(overflowY) && node.scrollHeight > node.clientHeight) ||
      (scrolls(overflowX) && node.scrollWidth > node.clientWidth)
    ) {
      found.push(node)
    }
  }
  return found
}

/** Scrolls each container just enough to show `element` (block "nearest"). */
function scrollIntoFrameView(element: Element) {
  for (const container of scrollingAncestors(element)) {
    const box = element.getBoundingClientRect()
    const area = container.getBoundingClientRect()
    if (box.top < area.top) container.scrollTop -= area.top - box.top
    else if (box.bottom > area.bottom) {
      container.scrollTop += Math.min(
        box.bottom - area.bottom,
        box.top - area.top
      )
    }
    if (box.left < area.left) container.scrollLeft -= area.left - box.left
    else if (box.right > area.right) {
      container.scrollLeft += Math.min(
        box.right - area.right,
        box.left - area.left
      )
    }
  }
}

// In the gallery, this module runs in a frame inside the gallery page. A
// dialog or menu that opens on load focuses itself, and cmdk scrolls its
// active item into view; the browser carries both on to every ancestor
// document, so the gallery page would jump to this frame. The frame is as
// tall as its page, so only the scroll containers inside it need to move:
// focus() skips scrolling, and scrollIntoView() moves only those containers.
// Keyboard focus is not a focus() call and still scrolls as usual. A lone
// example opened in its own tab keeps the browser's behaviour.
if (typeof window !== "undefined" && window.parent !== window) {
  const focus = HTMLElement.prototype.focus
  HTMLElement.prototype.focus = function focusInFrame(options) {
    focus.call(this, { ...options, preventScroll: true })
  }
  Element.prototype.scrollIntoView = function scrollIntoViewInFrame() {
    scrollIntoFrameView(this)
  }
}

/**
 * One example of the catalog, by component name and example id (the route
 * has checked both against names.ts).
 */
export function GalleryExample({ name, id }: { name: string; id: string }) {
  const entry = catalog[name]
  const ids = galleryExamples[name]
  if (!entry || !ids) return null
  const Example = Object.hasOwn(entry.ours, id)
    ? entry.ours[id]
    : entry.upstream[ids.upstream.indexOf(id)]
  return Example ? <Example /> : null
}
