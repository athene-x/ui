import type { Metadata } from "next"

import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"

import { Basics } from "@/features/server-components/basics"
import { Chat } from "@/features/server-components/chat"
import { Dates } from "@/features/server-components/dates"
import { Forms } from "@/features/server-components/forms"
import { RenderProps } from "@/features/server-components/render-props"

export const metadata: Metadata = { title: "Server components" }

// A server component only, as is every file it imports from
// features/server-components: it renders every value export of every
// component file without a directive (packages/ui's
// scripts/server-components.test.ts keeps it complete), and
// scripts/check-hydration.ts checks it for hydration mismatches.
const sections = [
  { title: "Basics", content: <Basics /> },
  { title: "Forms", content: <Forms /> },
  { title: "Chat", content: <Chat /> },
  { title: "Dates", content: <Dates /> },
  { title: "Render from a server component", content: <RenderProps /> },
]

export default function ServerComponentsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader>
        <PageHeaderTitle>Server components</PageHeaderTitle>
        <PageHeaderDescription>
          Every component without a directive, rendered from a server component,
          and client parts given a render element from one.
        </PageHeaderDescription>
      </PageHeader>
      {sections.map(({ title, content }) => (
        <section key={title} className="flex flex-col gap-3">
          <h2 className="text-lg font-medium">{title}</h2>
          {content}
        </section>
      ))}
    </div>
  )
}
