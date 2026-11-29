import type { Metadata } from "next"

import {
  Bubble,
  BubbleContent,
  BubbleGroup,
} from "@athene-x/ui/components/bubble"

export const metadata: Metadata = { title: "Support conversation" }

export default function ConversationPage() {
  return (
    <section
      className="grid max-w-3xl gap-6"
      aria-labelledby="conversation-title"
    >
      <h1
        id="conversation-title"
        className="font-heading text-2xl font-semibold"
      >
        Support conversation
      </h1>
      <BubbleGroup>
        <Bubble variant="muted">
          <BubbleContent>
            Welcome to Acme support. What can we help you with?
          </BubbleContent>
        </Bubble>
        <Bubble align="end">
          <BubbleContent>How do I find a customer by email?</BubbleContent>
        </Bubble>
        <Bubble variant="muted">
          <BubbleContent>
            Open the Customers page and enter their email in the search field.
          </BubbleContent>
        </Bubble>
      </BubbleGroup>
    </section>
  )
}
