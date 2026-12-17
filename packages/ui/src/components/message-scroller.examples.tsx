import { Bubble, BubbleContent } from "@athene-x/ui/components/bubble"
import { Message, MessageContent } from "@athene-x/ui/components/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@athene-x/ui/components/message-scroller"

const messages = [
  { id: "1", from: "user", text: "Hello there!" },
  { id: "2", from: "assistant", text: "Hey, how's it going?" },
  {
    id: "3",
    from: "user",
    text: "I'm prototyping a chat surface for our product docs. Can you sketch a component breakdown?",
  },
  {
    id: "4",
    from: "assistant",
    text: "Treat the chat as three layers: the shell, the transcript and the composer, so scrolling and the composer never fight each other.",
  },
  {
    id: "5",
    from: "user",
    text: "What about spacing when one reply is short and the next is long?",
  },
  {
    id: "6",
    from: "assistant",
    text: "Let the scroll container own the rhythm: one gap on the list, and keep a long reply in one bubble.",
  },
] as const

// `appearance="outline"`: the scroller framed as a card, opened at the latest
// message, with the jump back to it.
export function Outline() {
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <p className="text-sm text-muted-foreground">Outline</p>
      <MessageScrollerProvider defaultScrollPosition="end">
        <MessageScroller appearance="outline" className="h-80">
          <MessageScrollerViewport viewportLabel="Conversation">
            <MessageScrollerContent className="p-4">
              {messages.map((message) => (
                <MessageScrollerItem key={message.id} messageId={message.id}>
                  <Message align={message.from === "user" ? "end" : "start"}>
                    <MessageContent>
                      <Bubble
                        variant={message.from === "user" ? "default" : "muted"}
                      >
                        <BubbleContent>{message.text}</BubbleContent>
                      </Bubble>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              ))}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton jumpLabel="Jump to the latest message" />
        </MessageScroller>
      </MessageScrollerProvider>
    </div>
  )
}

// `emptyLabel`: the text a scroller shows while it holds no messages.
export function Empty() {
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <p className="text-sm text-muted-foreground">Empty</p>
      <MessageScrollerProvider>
        <MessageScroller appearance="outline" className="h-40">
          <MessageScrollerViewport viewportLabel="Conversation">
            <MessageScrollerContent emptyLabel="No messages yet. Say hello to start." />
          </MessageScrollerViewport>
        </MessageScroller>
      </MessageScrollerProvider>
    </div>
  )
}
