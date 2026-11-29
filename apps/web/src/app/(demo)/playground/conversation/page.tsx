import type { Metadata } from "next"

import { Bubble, BubbleContent } from "@athene-x/ui/components/bubble"
import { Marker, MarkerContent } from "@athene-x/ui/components/marker"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "@athene-x/ui/components/message"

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
      <MessageGroup>
        <Marker variant="separator">
          <MarkerContent render={<time dateTime="2026-11-30" />}>
            November 30, 2026
          </MarkerContent>
        </Marker>
        <Message>
          <MessageAvatar aria-hidden="true">A</MessageAvatar>
          <MessageContent>
            <MessageHeader>Acme Support</MessageHeader>
            <Bubble variant="muted">
              <BubbleContent>
                Welcome to Acme support. What can we help you with?
              </BubbleContent>
            </Bubble>
            <MessageFooter>
              <time dateTime="09:30">9:30 AM</time>
            </MessageFooter>
          </MessageContent>
        </Message>
        <Message align="end">
          <MessageContent>
            <MessageHeader>You</MessageHeader>
            <Bubble>
              <BubbleContent>How do I find a customer by email?</BubbleContent>
            </Bubble>
            <MessageFooter>
              <time dateTime="09:32">9:32 AM</time>
            </MessageFooter>
          </MessageContent>
        </Message>
        <Message>
          <MessageAvatar aria-hidden="true">A</MessageAvatar>
          <MessageContent>
            <MessageHeader>Acme Support</MessageHeader>
            <Bubble variant="muted">
              <BubbleContent>
                Open the Customers page and enter their email in the search
                field.
              </BubbleContent>
            </Bubble>
            <MessageFooter>
              <time dateTime="09:33">9:33 AM</time>
            </MessageFooter>
          </MessageContent>
        </Message>
      </MessageGroup>
    </section>
  )
}
