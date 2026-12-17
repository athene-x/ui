import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import {
  PageHeader,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"

import { ComponentGallery } from "@/features/gallery/components/component-gallery"
import { galleryNames, galleryTitle } from "@/features/gallery/names"

export const dynamicParams = false

export function generateStaticParams() {
  return galleryNames.map((name) => ({ name }))
}

export async function generateMetadata({
  params,
}: PageProps<"/components/[name]">): Promise<Metadata> {
  const { name } = await params
  return { title: galleryTitle(name) }
}

export default async function ComponentPage({
  params,
}: PageProps<"/components/[name]">) {
  const { name } = await params
  if (!galleryNames.includes(name)) notFound()

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/components"
        className="text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        All components
      </Link>
      <PageHeader>
        <PageHeaderTitle>{galleryTitle(name)}</PageHeaderTitle>
      </PageHeader>
      <ComponentGallery name={name} />
    </div>
  )
}
