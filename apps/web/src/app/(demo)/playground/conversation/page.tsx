import { IconFileSpreadsheet } from "@tabler/icons-react"
import type { Metadata } from "next"

import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@athene-x/ui/components/attachment"
import { Bubble, BubbleContent } from "@athene-x/ui/components/bubble"
import { Marker, MarkerContent } from "@athene-x/ui/components/marker"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
} from "@athene-x/ui/components/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@athene-x/ui/components/message-scroller"
import {
  PageHeader,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceLine,
  TraceTitle,
} from "@athene-x/ui/components/trace"

import { CodeExample } from "@/features/playground/components/code-example"
import { ConversationFeedback } from "@/features/playground/components/conversation-feedback"

export const metadata: Metadata = { title: "Support conversation" }

export default function ConversationPage() {
  return (
    <section
      className="grid max-w-3xl gap-6"
      aria-labelledby="conversation-title"
    >
      <PageHeader>
        <PageHeaderTitle id="conversation-title">
          Support conversation
        </PageHeaderTitle>
      </PageHeader>
      <MessageScrollerProvider defaultScrollPosition="start">
        <MessageScroller className="h-[min(72dvh,38rem)]">
          <MessageScrollerViewport viewportLabel="Support messages">
            <MessageScrollerContent>
              <MessageScrollerItem messageId="date">
                <Marker variant="separator">
                  <MarkerContent render={<time dateTime="2026-11-30" />}>
                    November 30, 2026
                  </MarkerContent>
                </Marker>
              </MessageScrollerItem>
              <MessageScrollerItem messageId="welcome">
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
              </MessageScrollerItem>
              <MessageScrollerItem messageId="question">
                <Message align="end">
                  <MessageContent>
                    <MessageHeader>You</MessageHeader>
                    <Bubble>
                      <BubbleContent>
                        How do I find a customer by email?
                      </BubbleContent>
                    </Bubble>
                    <MessageFooter>
                      <time dateTime="09:32">9:32 AM</time>
                    </MessageFooter>
                  </MessageContent>
                </Message>
              </MessageScrollerItem>
              <MessageScrollerItem messageId="answer">
                <Message>
                  <MessageAvatar aria-hidden="true">A</MessageAvatar>
                  <MessageContent>
                    <MessageHeader>Acme Support</MessageHeader>
                    <Bubble variant="muted">
                      <BubbleContent>
                        Open the Customers page and enter their email in the
                        search field.
                      </BubbleContent>
                    </Bubble>
                    <Attachment size="sm">
                      <AttachmentMedia>
                        <IconFileSpreadsheet aria-hidden="true" />
                      </AttachmentMedia>
                      <AttachmentContent>
                        <AttachmentTitle>customer-sample.csv</AttachmentTitle>
                        <AttachmentDescription>
                          Sample customer record
                        </AttachmentDescription>
                      </AttachmentContent>
                      <AttachmentTrigger
                        openLabel="Download customer sample CSV"
                        render={
                          <a
                            download="customer-sample.csv"
                            href="data:text/csv;charset=utf-8,name%2Cemail%0AJane%20Cooper%2Cjane%40example.com%0A"
                            aria-label="Download customer sample CSV"
                          />
                        }
                      />
                    </Attachment>
                    <Trace spacing="sm" className="max-w-md">
                      <TraceCollapsible>
                        <TraceCollapsibleTrigger>
                          <TraceLine>
                            <TraceTitle>Search tips</TraceTitle>
                          </TraceLine>
                        </TraceCollapsibleTrigger>
                        <TraceCollapsibleContent>
                          <TraceLine>
                            <TraceDescription>
                              Check the email for typos. If it still returns no
                              results, try searching by the customer’s name or
                              company.
                            </TraceDescription>
                          </TraceLine>
                        </TraceCollapsibleContent>
                      </TraceCollapsible>
                    </Trace>
                    <CodeExample />
                    <MessageFooter>
                      <time dateTime="09:33">9:33 AM</time>
                    </MessageFooter>
                  </MessageContent>
                </Message>
              </MessageScrollerItem>
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton direction="start" />
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
      <ConversationFeedback />
    </section>
  )
}
