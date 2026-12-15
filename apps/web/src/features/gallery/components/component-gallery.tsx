"use client"

import { IconExternalLink } from "@tabler/icons-react"
import * as React from "react"

import { galleryExamples } from "@/features/gallery/names"

/**
 * The least height of a frame that holds something fixed (an open dialog,
 * sheet, menu or a sidebar): those size to the frame's viewport, not to the
 * page, so the page's height alone would cut them off.
 */
const FIXED_MIN_HEIGHT = 600

function holdsFixed(document: Document): boolean {
  for (const element of document.body.querySelectorAll("*")) {
    // Skip what shows nothing: an empty layer (the toast viewport) or a
    // visually hidden 1px input that Base UI fixes at the top left.
    if (getComputedStyle(element).position !== "fixed") continue
    const { width, height } = element.getBoundingClientRect()
    if (width > 1 && height > 1) return true
  }
  return false
}

/**
 * Sizes the frame to its page. Same origin, so the frame's document can be
 * read directly; it is measured again whenever it resizes or changes.
 */
function useFitToContent(frame: React.RefObject<HTMLIFrameElement | null>) {
  const [height, setHeight] = React.useState<number>()

  const attach = React.useCallback(() => {
    const document = frame.current?.contentDocument
    if (!document?.body) return undefined
    let pending = 0
    let current = 0
    let lastGrowth = 0
    const measure = () => {
      cancelAnimationFrame(pending)
      pending = requestAnimationFrame(() => {
        const viewport = document.documentElement.clientHeight
        // The body, not the root: the root is never shorter than the frame.
        const content = document.body.scrollHeight
        let next = holdsFixed(document)
          ? Math.max(content, FIXED_MIN_HEIGHT)
          : content
        // A page as tall as its viewport (min-h-screen, a sidebar's
        // min-h-svh) plus the frame's padding outgrows any height by the
        // same few pixels each time: stop at the second equal step.
        const growth = next - viewport
        if (growth > 0 && growth === lastGrowth) next = current
        lastGrowth = growth > 0 ? growth : 0
        if (next !== current) {
          current = next
          setHeight(next)
        }
      })
    }
    const resize = new ResizeObserver(measure)
    resize.observe(document.body)
    const mutation = new MutationObserver(measure)
    mutation.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
    })
    measure()
    return () => {
      cancelAnimationFrame(pending)
      resize.disconnect()
      mutation.disconnect()
    }
  }, [frame])

  return { height, attach }
}

function ExampleFrame({
  name,
  id,
  title,
}: {
  name: string
  id: string
  title: string
}) {
  const frame = React.useRef<HTMLIFrameElement>(null)
  const { height, attach } = useFitToContent(frame)
  const detach = React.useRef<(() => void) | undefined>(undefined)
  const src = `/examples/${name}/${id}`

  React.useEffect(() => {
    // The frame may have loaded before this page hydrated, and then its
    // load event came before React listened for it.
    const document = frame.current?.contentDocument
    if (document?.readyState === "complete" && document.URL !== "about:blank") {
      detach.current = attach()
    }
    return () => detach.current?.()
  }, [attach])

  return (
    <section className="flex flex-col gap-2" aria-labelledby={`${id}-title`}>
      <div className="flex items-center justify-between gap-4">
        <h2 id={`${id}-title`} className="text-sm font-medium">
          {title}
        </h2>
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Open
          <IconExternalLink aria-hidden="true" className="size-4" />
          <span className="sr-only">{title} in a new tab</span>
        </a>
      </div>
      {/* The border sits on a wrapper so the frame's viewport is exactly
          the height set on it. */}
      <div className="overflow-hidden rounded-lg border bg-background">
        {/* oxlint-disable-next-line react/iframe-missing-sandbox -- our own page, which the gallery reads to size the frame */}
        <iframe
          ref={frame}
          src={src}
          title={title}
          loading="lazy"
          onLoad={() => {
            detach.current?.()
            detach.current = attach()
          }}
          style={{ height: height ?? 240 }}
          className="block w-full"
        />
      </div>
    </section>
  )
}

/** "InCard" reads "In card"; upstream's "SidebarFloatingExample" reads
 * "shadcn: Sidebar floating". */
function exampleTitle(id: string, upstream: boolean): string {
  const base = upstream ? id.replace(/Example$/, "") : id
  const words = base.replaceAll(/(?<=[a-z0-9])(?=[A-Z])/g, " ").toLowerCase()
  const title = words.charAt(0).toUpperCase() + words.slice(1)
  return upstream ? `shadcn: ${title}` : title
}

/**
 * Every example of one component, each in its own frame: many open a
 * dialog, menu or sheet on load, and in one page they would cover each
 * other and the app around them.
 */
export function ComponentGallery({ name }: { name: string }) {
  const entry = galleryExamples[name]
  if (!entry) return null
  return (
    <div className="flex flex-col gap-8">
      {entry.ours.map((id) => (
        <ExampleFrame
          key={id}
          name={name}
          id={id}
          title={exampleTitle(id, false)}
        />
      ))}
      {entry.upstream.map((id) => (
        <ExampleFrame
          key={id}
          name={name}
          id={id}
          title={exampleTitle(id, true)}
        />
      ))}
    </div>
  )
}
