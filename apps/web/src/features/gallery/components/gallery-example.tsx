"use client"

import { catalog } from "@/features/gallery/catalog"
import { galleryExamples } from "@/features/gallery/names"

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
