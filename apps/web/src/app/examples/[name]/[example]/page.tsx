import type { Metadata } from "next"
import { notFound } from "next/navigation"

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

  return (
    <div className="bg-background p-4 font-sans text-foreground antialiased">
      <GalleryExample name={name} id={example} />
    </div>
  )
}
