import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { cn } from "@athene-x/ui/lib/utils"

import { GalleryExample } from "@/features/gallery/components/gallery-example"
import { galleryExamples, galleryTitle } from "@/features/gallery/names"

// One example on its own page, without the app around it: the gallery shows
// each in a frame, so a dialog or menu that opens on load stays inside it.

export const dynamicParams = false

export function generateStaticParams() {
  return Object.entries(galleryExamples).flatMap(([name, { ours, upstream }]) =>
    [...ours, ...upstream].map((example) => ({ name, example }))
  )
}

export async function generateMetadata({
  params,
}: PageProps<"/examples/[name]/[example]">): Promise<Metadata> {
  const { name, example } = await params
  return { title: `${galleryTitle(name)}: ${example}` }
}

export default async function ExamplePage({
  params,
}: PageProps<"/examples/[name]/[example]">) {
  const { name, example } = await params
  const entry = galleryExamples[name]
  if (!entry || ![...entry.ours, ...entry.upstream].includes(example)) {
    notFound()
  }

  // Upstream's examples bring their own padded, screen-high wrapper; padding
  // around it would make the page taller than any frame it is given.
  const upstream = entry.upstream.includes(example)
  return (
    <div
      className={cn(
        "bg-background font-sans text-foreground antialiased",
        !upstream && "p-4"
      )}
    >
      <GalleryExample name={name} id={example} />
    </div>
  )
}
