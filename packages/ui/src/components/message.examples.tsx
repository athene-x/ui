import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@athene-x/ui/components/avatar"
import { Bubble, BubbleContent } from "@athene-x/ui/components/bubble"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "@athene-x/ui/components/message"

const photo =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#0f766e"/><circle cx="20" cy="16" r="7" fill="#f8fafc"/><rect x="8" y="26" width="24" height="14" rx="7" fill="#f8fafc"/></svg>`
  )

// Upstream's message example is not vendored (it needs the `ai` package), so
// this shows the parts: avatar, header, bubble and footer on both sides.
export function Conversation() {
  return (
    <MessageGroup className="w-full max-w-md">
      <Message>
        <MessageAvatar>
          <Avatar>
            <AvatarImage src={photo} alt="Olivia" />
            <AvatarFallback>OM</AvatarFallback>
          </Avatar>
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Olivia</MessageHeader>
          <Bubble variant="muted">
            <BubbleContent>
              I checked the logs. The retry finished and the missing invoices
              are included now.
            </BubbleContent>
          </Bubble>
          <MessageFooter>
            <time dateTime="09:00">9:00 AM</time>
          </MessageFooter>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <MessageHeader>You</MessageHeader>
          <Bubble>
            <BubbleContent>Thanks, I will send the update today.</BubbleContent>
          </Bubble>
          <MessageFooter>Delivered</MessageFooter>
        </MessageContent>
      </Message>
    </MessageGroup>
  )
}

// `loading` and `loadingLabel` on MessageFooter: the status while a message is
// on its way, under one that has arrived.
export function Sending() {
  return (
    <MessageGroup className="w-full max-w-md">
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>Can we keep this quiet until Friday?</BubbleContent>
          </Bubble>
          <MessageFooter loading={false}>Delivered</MessageFooter>
        </MessageContent>
      </Message>
      <Message align="end" aria-busy>
        <MessageContent>
          <Bubble>
            <BubbleContent>And send the draft to Marina.</BubbleContent>
          </Bubble>
          <MessageFooter loading loadingLabel="Sending…" />
        </MessageContent>
      </Message>
    </MessageGroup>
  )
}
