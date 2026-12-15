import { IconCheck, IconMessage, IconPencil, IconX } from "@tabler/icons-react"

import { Avatar, AvatarFallback } from "@athene-x/ui/components/avatar"
import { Badge } from "@athene-x/ui/components/badge"
import {
  Timeline,
  TimelineDescription,
  TimelineIndicator,
  TimelineItem,
  TimelineTime,
  TimelineTitle,
} from "@athene-x/ui/components/timeline"

export function Default() {
  return (
    <Timeline aria-label="Activity" className="w-[32rem]">
      <TimelineItem>
        <TimelineIndicator />
        <TimelineTitle>Preeya submitted the request</TimelineTitle>
        <TimelineTime dateTime="2026-11-12T09:14">12 Nov, 09:14</TimelineTime>
      </TimelineItem>
      <TimelineItem>
        <TimelineIndicator variant="brand">
          <IconMessage />
        </TimelineIndicator>
        <TimelineTitle>Somchai commented</TimelineTitle>
        <TimelineTime dateTime="2026-11-13T15:02">13 Nov, 15:02</TimelineTime>
        <TimelineDescription>
          Please attach the supplier quote before finance reviews it.
        </TimelineDescription>
      </TimelineItem>
      <TimelineItem>
        <TimelineIndicator variant="success">
          <IconCheck />
        </TimelineIndicator>
        <TimelineTitle>Wanida approved</TimelineTitle>
        <TimelineTime dateTime="2026-11-14T10:30">14 Nov, 10:30</TimelineTime>
      </TimelineItem>
    </Timeline>
  )
}

export function Variants() {
  return (
    <Timeline aria-label="Changes" className="w-80">
      <TimelineItem>
        <TimelineIndicator>
          <IconPencil />
        </TimelineIndicator>
        <TimelineTitle>Edited</TimelineTitle>
      </TimelineItem>
      <TimelineItem>
        <TimelineIndicator variant="brand">
          <IconMessage />
        </TimelineIndicator>
        <TimelineTitle>Commented</TimelineTitle>
      </TimelineItem>
      <TimelineItem>
        <TimelineIndicator variant="success">
          <IconCheck />
        </TimelineIndicator>
        <TimelineTitle>Approved</TimelineTitle>
      </TimelineItem>
      <TimelineItem>
        <TimelineIndicator variant="warning">
          <IconPencil />
        </TimelineIndicator>
        <TimelineTitle>Sent back for changes</TimelineTitle>
      </TimelineItem>
      <TimelineItem>
        <TimelineIndicator variant="destructive">
          <IconX />
        </TimelineIndicator>
        <TimelineTitle>Rejected</TimelineTitle>
      </TimelineItem>
    </Timeline>
  )
}

export function WithAvatars() {
  return (
    <Timeline aria-label="Comments" className="w-[32rem]">
      <TimelineItem>
        <TimelineIndicator>
          <Avatar size="sm" decorative>
            <AvatarFallback>PN</AvatarFallback>
          </Avatar>
        </TimelineIndicator>
        <TimelineTitle>Preeya Naree</TimelineTitle>
        <TimelineTime dateTime="2026-11-30T09:00">2h ago</TimelineTime>
        <TimelineDescription>Uploaded the contract</TimelineDescription>
      </TimelineItem>
      <TimelineItem>
        <TimelineIndicator>
          <Avatar size="sm" decorative>
            <AvatarFallback>SK</AvatarFallback>
          </Avatar>
        </TimelineIndicator>
        <TimelineTitle>Somchai Kittisak</TimelineTitle>
        <TimelineTime dateTime="2026-11-30T10:00">1h ago</TimelineTime>
        <TimelineDescription>Asked for a signed copy</TimelineDescription>
      </TimelineItem>
    </Timeline>
  )
}

export function Small() {
  return (
    <div className="grid w-[32rem] gap-2">
      <p className="text-sm font-medium">Small</p>
      <Timeline size="sm" aria-label="Activity">
        <TimelineItem>
          <TimelineIndicator />
          <TimelineTitle>Preeya submitted the request</TimelineTitle>
          <TimelineTime dateTime="2026-11-12T09:14">12 Nov, 09:14</TimelineTime>
        </TimelineItem>
        <TimelineItem>
          <TimelineIndicator variant="brand">
            <IconMessage />
          </TimelineIndicator>
          <TimelineTitle>Somchai commented</TimelineTitle>
          <TimelineTime dateTime="2026-11-13T15:02">13 Nov, 15:02</TimelineTime>
          <TimelineDescription>
            Please attach the supplier quote before finance reviews it.
          </TimelineDescription>
        </TimelineItem>
        <TimelineItem>
          <TimelineIndicator variant="success">
            <IconCheck />
          </TimelineIndicator>
          <TimelineTitle>Wanida approved</TimelineTitle>
          <TimelineTime dateTime="2026-11-14T10:30">14 Nov, 10:30</TimelineTime>
        </TimelineItem>
      </Timeline>
    </div>
  )
}

// Anything after the title and time lines up under the title.
export function ExtraContent() {
  return (
    <Timeline aria-label="Task history" className="w-[32rem]">
      <TimelineItem>
        <TimelineIndicator variant="brand" />
        <TimelineTitle>Status changed</TimelineTitle>
        <TimelineTime dateTime="2026-11-30T11:00">11:00</TimelineTime>
        <div className="flex items-center gap-2">
          <Badge size="sm">To do</Badge>→
          <Badge size="sm" variant="brand">
            In progress
          </Badge>
        </div>
      </TimelineItem>
      <TimelineItem>
        <TimelineIndicator />
        <TimelineTitle>Somchai commented</TimelineTitle>
        <TimelineTime dateTime="2026-11-30T11:05">11:05</TimelineTime>
        <blockquote className="rounded-md border p-3">
          Starting on this now.
        </blockquote>
      </TimelineItem>
    </Timeline>
  )
}
