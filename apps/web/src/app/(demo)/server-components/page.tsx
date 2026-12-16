import type { Metadata } from "next"

import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"

import { Dates } from "@/features/server-components/dates"

export const metadata: Metadata = { title: "Server components" }

// A server component only: everything here is rendered on the server and
// checked for hydration mismatches by scripts/check-hydration.ts.
export default function ServerComponentsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader>
        <PageHeaderTitle>Server components</PageHeaderTitle>
        <PageHeaderDescription>
          Components rendered from a server component.
        </PageHeaderDescription>
      </PageHeader>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Dates</h2>
        <Dates />
      </section>
    </div>
  )
}
