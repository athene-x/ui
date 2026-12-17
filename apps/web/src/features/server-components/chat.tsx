import { IconFileText, IconSearch, IconTerminal } from "@tabler/icons-react"

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@athene-x/ui/components/attachment"
import {
  Bubble,
  BubbleContent,
  BubbleGroup,
  BubbleReactions,
} from "@athene-x/ui/components/bubble"
import {
  Marker,
  MarkerContent,
  MarkerIcon,
  markerVariants,
} from "@athene-x/ui/components/marker"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "@athene-x/ui/components/message"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@athene-x/ui/components/trace"

/** Chat and AI components: a conversation, attachments and a trace. */
export function Chat() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <Marker variant="separator">
          <MarkerContent>Today</MarkerContent>
        </Marker>
        <MessageGroup>
          <Message>
            <MessageAvatar>
              <span
                aria-hidden="true"
                className="grid size-8 place-items-center rounded-full bg-muted text-xs font-medium"
              >
                OM
              </span>
            </MessageAvatar>
            <MessageContent>
              <MessageHeader>Olivia</MessageHeader>
              <BubbleGroup>
                <Bubble variant="muted">
                  <BubbleContent>The retry finished.</BubbleContent>
                </Bubble>
                <Bubble variant="muted">
                  <BubbleContent>
                    The missing invoices are included now.
                  </BubbleContent>
                  <BubbleReactions>
                    <span aria-hidden="true">👍</span>
                    <span className="sr-only">Reaction: thumbs up</span>
                  </BubbleReactions>
                </Bubble>
              </BubbleGroup>
              <MessageFooter>
                <time dateTime="09:00">9:00 AM</time>
              </MessageFooter>
            </MessageContent>
          </Message>
          <Message align="end">
            <MessageContent>
              <Bubble>
                <BubbleContent>Thanks, I will send the update.</BubbleContent>
              </Bubble>
              <MessageFooter loading loadingLabel="Sending" />
            </MessageContent>
          </Message>
        </MessageGroup>
        <Marker>
          <MarkerIcon>
            <IconFileText />
          </MarkerIcon>
          <MarkerContent>Olivia shared a file</MarkerContent>
        </Marker>
        <div className={markerVariants({ variant: "border" })}>
          <span className="text-sm text-muted-foreground">
            A marker style on a plain element
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <AttachmentGroup className="gap-2">
          <Attachment state="done" doneLabel="Uploaded">
            <AttachmentMedia>
              <IconFileText />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>report.pdf</AttachmentTitle>
              <AttachmentDescription>2.4 MB</AttachmentDescription>
            </AttachmentContent>
            <AttachmentTrigger openLabel="Open report.pdf" />
            <AttachmentActions>
              <AttachmentAction actionLabel="Remove report.pdf">
                ×
              </AttachmentAction>
            </AttachmentActions>
          </Attachment>
        </AttachmentGroup>

        <Trace>
          <TraceLine status="complete" completeLabel="Done">
            <TraceIcon>
              <IconSearch />
            </TraceIcon>
            <TraceTitle>Searched 52 files</TraceTitle>
            <TraceDescription>3 matches</TraceDescription>
          </TraceLine>
          <TraceCollapsible>
            <TraceCollapsibleTrigger>
              <TraceLine>
                <TraceIcon>
                  <IconTerminal />
                </TraceIcon>
                <TraceTitle>Ran node --version</TraceTitle>
              </TraceLine>
            </TraceCollapsibleTrigger>
            <TraceCollapsibleContent>v26.0.0</TraceCollapsibleContent>
          </TraceCollapsible>
        </Trace>
      </div>
    </div>
  )
}
