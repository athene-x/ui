import type { Metadata } from "next"
import Link from "next/link"

import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"

import {
  galleryExamples,
  galleryNames,
  galleryTitle,
} from "@/features/gallery/names"

export const metadata: Metadata = { title: "Components" }

export default function ComponentsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader>
        <PageHeaderTitle>Components</PageHeaderTitle>
        <PageHeaderDescription>
          Every example of every component, ours and shadcn&apos;s. See also{" "}
          <Link href="/server-components" className="underline">
            components rendered from a server component
          </Link>
          .
        </PageHeaderDescription>
      </PageHeader>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {galleryNames.map((name) => {
          const { ours, upstream } = galleryExamples[name]!
          const count = ours.length + upstream.length
          return (
            <li key={name}>
              <Link
                href={`/components/${name}`}
                className="flex items-baseline justify-between gap-2 rounded-lg border px-4 py-3 text-sm hover:bg-muted"
              >
                <span className="font-medium">{galleryTitle(name)}</span>
                <span className="text-muted-foreground">
                  {count} {count === 1 ? "example" : "examples"}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
