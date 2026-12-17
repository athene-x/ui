import { ScrollArea } from "@athene-x/ui/components/scroll-area"

const tags = Array.from(
  { length: 30 },
  (_, index) => `v1.2.0-beta.${30 - index}`
)

const stages = ["Lead", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]

// Upstream ships no scroll area example. A list taller than its box, with
// upstream's vertical bar; `regionLabel` names the scrolling region.
export function Vertical() {
  return (
    <ScrollArea
      regionLabel="Tags"
      className="h-72 w-48 rounded-md border border-border"
    >
      <div className="p-4">
        <p className="mb-4 text-sm font-medium">Tags</p>
        {tags.map((tag) => (
          <p key={tag} className="border-b border-border py-2 text-sm">
            {tag}
          </p>
        ))}
      </div>
    </ScrollArea>
  )
}

// `orientation="horizontal"`: a row wider than its box, with a horizontal
// bar only.
export function Horizontal() {
  return (
    <ScrollArea
      regionLabel="Pipeline stages"
      orientation="horizontal"
      className="w-80 rounded-md border border-border"
    >
      <ol className="flex w-max gap-3 p-4">
        {stages.map((stage) => (
          <li
            key={stage}
            className="flex h-24 w-32 items-center justify-center rounded-md bg-muted text-sm"
          >
            {stage}
          </li>
        ))}
      </ol>
    </ScrollArea>
  )
}

// `orientation="both"`: content that overflows both ways, with both bars and
// the corner between them.
export function Both() {
  return (
    <ScrollArea
      regionLabel="Seating plan"
      orientation="both"
      className="h-56 w-80 rounded-md border border-border"
    >
      <div className="grid w-[36rem] grid-cols-8 gap-2 p-4">
        {Array.from({ length: 64 }, (_, index) => (
          <div
            key={index}
            className="flex size-14 items-center justify-center rounded-md bg-muted text-sm tabular-nums"
          >
            {String.fromCharCode(65 + Math.floor(index / 8))}
            {(index % 8) + 1}
          </div>
        ))}
      </div>
    </ScrollArea>
  )
}
