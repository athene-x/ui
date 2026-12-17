"use client"

import { useState } from "react"

import { Button } from "@athene-x/ui/components/button"
import {
  Gantt,
  GanttBar,
  GanttBaseline,
  GanttGroup,
  GanttList,
  GanttMarker,
  GanttRow,
  GanttTimeline,
  GanttTodayButton,
  GanttToolbar,
  type GanttVariant,
} from "@athene-x/ui/components/gantt"

// Every example passes a fixed `today` and `locale`, so the timeline looks
// the same on every day and in every browser.

const dec = (day: number) => new Date(2026, 11, day)

const tasks = [
  { id: "design", title: "Design login", start: dec(3), end: dec(5) },
  { id: "api", title: "Connect API", start: dec(4), end: dec(9) },
  { id: "test", title: "Test", start: dec(10), end: dec(11) },
]

export function Basic() {
  return (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={dec(9)}>
      <GanttTimeline>
        {tasks.map((task) => (
          <GanttRow key={task.id} id={task.id} label={task.title}>
            <GanttBar
              id={task.id}
              start={task.start}
              end={task.end}
              label={task.title}
            >
              {task.title}
            </GanttBar>
          </GanttRow>
        ))}
      </GanttTimeline>
    </Gantt>
  )
}

export function Workload() {
  return (
    <Gantt
      start={dec(1)}
      end={dec(14)}
      locale="en"
      today={dec(9)}
      label="Workload"
    >
      <GanttTimeline>
        <GanttRow id="somchai" label="Somchai">
          <GanttBar id="login" start={dec(1)} end={dec(5)} label="Login">
            Login
          </GanttBar>
          <GanttBar id="review" start={dec(6)} end={dec(8)} label="Review">
            Review
          </GanttBar>
          <GanttBar
            id="hotfix"
            start={dec(5)}
            end={dec(7)}
            label="Hotfix"
            variant="destructive"
          >
            Hotfix
          </GanttBar>
        </GanttRow>
        <GanttRow id="preeya" label="Preeya">
          <GanttBar
            id="api"
            start={dec(2)}
            end={dec(4)}
            label="API"
            variant="brand"
          >
            API
          </GanttBar>
          <GanttBar
            id="docs"
            start={dec(9)}
            end={dec(11)}
            label="Docs"
            variant="brand"
          >
            Docs
          </GanttBar>
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  )
}

const colors: { variant: GanttVariant; title: string }[] = [
  { variant: "neutral", title: "Neutral" },
  { variant: "brand", title: "Brand" },
  { variant: "success", title: "Success" },
  { variant: "warning", title: "Warning" },
  { variant: "destructive", title: "Destructive" },
]

export function Colors() {
  return (
    <Gantt start={dec(1)} end={dec(7)} locale="en" today={null}>
      <GanttTimeline>
        {colors.map(({ variant, title }) => (
          <GanttRow key={variant} id={variant} label={title}>
            <GanttBar
              id={variant}
              start={dec(1)}
              end={dec(4)}
              label={title}
              variant={variant}
            >
              {title}
            </GanttBar>
          </GanttRow>
        ))}
      </GanttTimeline>
    </Gantt>
  )
}

export function Progress() {
  return (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="design" label="Design">
          <GanttBar
            id="design"
            start={dec(3)}
            end={dec(6)}
            label="Design"
            progress={50}
          >
            Design
          </GanttBar>
        </GanttRow>
        <GanttRow id="research" label="Research">
          <GanttBar
            id="research"
            start={new Date(2026, 10, 29)}
            end={dec(2)}
            label="Research"
            progress={75}
          >
            Research
          </GanttBar>
        </GanttRow>
        <GanttRow id="build" label="Build">
          <GanttBar id="build" start={dec(7)} end={dec(10)} label="Build">
            Build
          </GanttBar>
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  )
}

export function ClickableBars() {
  const [selected, setSelected] = useState("none")

  return (
    <div className="flex flex-col gap-3">
      <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
        <GanttTimeline>
          {tasks.map((task) => (
            <GanttRow key={task.id} id={task.id} label={task.title}>
              <GanttBar
                id={task.id}
                start={task.start}
                end={task.end}
                label={task.title}
                tooltip={`${task.title}, open the details`}
                onClick={() => setSelected(task.title)}
              >
                {task.title}
              </GanttBar>
            </GanttRow>
          ))}
        </GanttTimeline>
      </Gantt>
      <p className="text-sm text-muted-foreground">Selected: {selected}</p>
    </div>
  )
}

export function Baseline() {
  return (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline>
        <GanttRow id="late" label="Late task">
          <GanttBar id="late" start={dec(4)} end={dec(9)} label="Late task">
            Late task
          </GanttBar>
          <GanttBaseline start={dec(3)} end={dec(6)} />
        </GanttRow>
        <GanttRow id="planned" label="Not started">
          <GanttBaseline start={dec(8)} end={dec(10)} variant="brand" />
        </GanttRow>
        <GanttRow id="team" label="Team">
          <GanttBar id="alpha" start={dec(2)} end={dec(5)} label="Alpha">
            Alpha
          </GanttBar>
          <GanttBar
            id="beta"
            start={dec(4)}
            end={dec(8)}
            label="Beta"
            variant="brand"
          >
            Beta
          </GanttBar>
          <GanttBaseline
            start={dec(4)}
            end={dec(6)}
            variant="brand"
            appearance="frame"
            barId="beta"
          />
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  )
}

export function Markers() {
  return (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline>
        <GanttMarker id="beta" date={dec(5)} label="Beta" variant="warning">
          <strong>Beta</strong> and store review
        </GanttMarker>
        <GanttMarker id="freeze" date={dec(9)} label="Code freeze" />
        {tasks.map((task) => (
          <GanttRow key={task.id} id={task.id} label={task.title}>
            <GanttBar
              id={task.id}
              start={task.start}
              end={task.end}
              label={task.title}
            >
              {task.title}
            </GanttBar>
          </GanttRow>
        ))}
      </GanttTimeline>
    </Gantt>
  )
}

const owned = [
  { ...tasks[0]!, owner: "Mali", status: "Done" },
  { ...tasks[1]!, owner: "Somchai", status: "In progress" },
  { ...tasks[2]!, owner: "Unassigned", status: "Open" },
]

export function WithList() {
  return (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttList
        title="Tasks"
        columns={[
          { id: "owner", title: "Owner", width: "6rem" },
          { id: "status", title: "Status" },
        ]}
      />
      <GanttTimeline>
        {owned.map((task) => (
          <GanttRow
            key={task.id}
            id={task.id}
            label={task.title}
            cells={{ owner: task.owner, status: task.status }}
          >
            <GanttBar
              id={task.id}
              start={task.start}
              end={task.end}
              label={task.title}
            >
              {task.title}
            </GanttBar>
          </GanttRow>
        ))}
      </GanttTimeline>
    </Gantt>
  )
}

export function WithToolbar() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <Gantt
      start={dec(1)}
      end={dec(31)}
      locale="en"
      today={dec(10)}
      listCollapsed={collapsed}
    >
      <GanttToolbar>
        <GanttTodayButton />
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCollapsed((value) => !value)}
        >
          {collapsed ? "Show list" : "Hide list"}
        </Button>
      </GanttToolbar>
      <GanttList title="Tasks" />
      <GanttTimeline>
        {[
          ...tasks,
          { id: "launch", title: "Launch", start: dec(21), end: dec(23) },
        ].map((task) => (
          <GanttRow key={task.id} id={task.id} label={task.title}>
            <GanttBar
              id={task.id}
              start={task.start}
              end={task.end}
              label={task.title}
            >
              {task.title}
            </GanttBar>
          </GanttRow>
        ))}
      </GanttTimeline>
    </Gantt>
  )
}

export function TodayOutOfRange() {
  return (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={dec(30)}>
      <GanttToolbar>
        <GanttTodayButton />
        <p className="text-sm text-muted-foreground">
          Today is after this range
        </p>
      </GanttToolbar>
      <GanttTimeline>
        {tasks.map((task) => (
          <GanttRow key={task.id} id={task.id} label={task.title}>
            <GanttBar
              id={task.id}
              start={task.start}
              end={task.end}
              label={task.title}
            >
              {task.title}
            </GanttBar>
          </GanttRow>
        ))}
      </GanttTimeline>
    </Gantt>
  )
}

export function Groups() {
  return (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttList title="Projects" />
      <GanttTimeline>
        <GanttGroup label="Website">
          {tasks.slice(0, 2).map((task) => (
            <GanttRow key={task.id} id={task.id} label={task.title}>
              <GanttBar
                id={task.id}
                start={task.start}
                end={task.end}
                label={task.title}
              >
                {task.title}
              </GanttBar>
            </GanttRow>
          ))}
        </GanttGroup>
        <GanttGroup label="Mobile app" start={dec(7)} end={dec(13)}>
          <GanttRow id="store" label="Store listing">
            <GanttBar
              id="store"
              start={dec(8)}
              end={dec(10)}
              label="Store listing"
              variant="brand"
            >
              Store listing
            </GanttBar>
          </GanttRow>
        </GanttGroup>
      </GanttTimeline>
    </Gantt>
  )
}

const owners = ["Mali", "Somchai", "Preeya"]

const backlog = Array.from({ length: 100 }, (_, index) => ({
  id: `task-${index + 1}`,
  title: `Task ${index + 1}`,
  start: dec(1 + (index % 10)),
  end: dec(3 + (index % 10)),
  owner: owners[index % owners.length],
}))

export function ManyRows() {
  return (
    <Gantt
      start={dec(1)}
      end={dec(14)}
      locale="en"
      today={null}
      label="Backlog"
      virtualized
      className="h-80"
    >
      <GanttList title="Tasks" columns={[{ id: "owner", title: "Owner" }]} />
      <GanttTimeline>
        {backlog.map((task) => (
          <GanttRow
            key={task.id}
            id={task.id}
            label={task.title}
            cells={{ owner: task.owner }}
          >
            <GanttBar
              id={task.id}
              start={task.start}
              end={task.end}
              label={task.title}
            >
              {task.title}
            </GanttBar>
          </GanttRow>
        ))}
      </GanttTimeline>
    </Gantt>
  )
}

export function DaysOff() {
  return (
    <Gantt
      start={dec(1)}
      end={dec(14)}
      locale="en"
      today={null}
      showWeekdays
      nonWorkingDays={[{ date: dec(10), label: "Founders' day" }]}
    >
      <GanttTimeline>
        <GanttRow id="build" label="Build">
          <GanttBar id="build" start={dec(2)} end={dec(4)} label="Build">
            Build
          </GanttBar>
        </GanttRow>
        <GanttRow id="release" label="Release">
          <GanttBar id="release" start={dec(8)} end={dec(11)} label="Release">
            Release
          </GanttBar>
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  )
}

export function WeekScale() {
  return (
    <Gantt
      start={dec(1)}
      end={dec(31)}
      scale="week"
      locale="en"
      today={null}
      label="Weekly timeline"
    >
      <GanttTimeline>
        <GanttRow id="plan" label="Plan">
          <GanttBar id="plan" start={dec(1)} end={dec(9)} label="Plan">
            Plan
          </GanttBar>
        </GanttRow>
        <GanttRow id="ship" label="Ship">
          <GanttBar id="ship" start={dec(14)} end={dec(24)} label="Ship">
            Ship
          </GanttBar>
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  )
}

export function QuarterScale() {
  return (
    <Gantt
      start={new Date(2026, 9, 1)}
      end={new Date(2027, 2, 31)}
      scale="quarter"
      locale="en"
      today={null}
      label="Quarterly timeline"
    >
      <GanttTimeline>
        <GanttRow id="budget" label="Budget">
          <GanttBar
            id="budget"
            start={new Date(2026, 10, 1)}
            end={new Date(2027, 0, 15)}
            label="Budget"
          >
            Budget
          </GanttBar>
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  )
}

export function Thai() {
  return (
    <Gantt
      start={new Date(2026, 10, 25)}
      end={dec(14)}
      locale="th"
      today={dec(3)}
      label="ไทม์ไลน์งาน"
      todayLabel="วันนี้"
      continuesBeforeLabel="เริ่มก่อนช่วงนี้"
    >
      <GanttTimeline>
        <GanttRow id="quote" label="ตรวจใบเสนอราคา">
          <GanttBar
            id="quote"
            start={dec(2)}
            end={dec(4)}
            label="ตรวจใบเสนอราคา"
          >
            ตรวจใบเสนอราคา
          </GanttBar>
        </GanttRow>
        <GanttRow id="old" label="งานค้าง">
          <GanttBar
            id="old"
            start={new Date(2026, 10, 20)}
            end={dec(1)}
            label="งานค้าง"
          >
            งานค้าง
          </GanttBar>
        </GanttRow>
      </GanttTimeline>
    </Gantt>
  )
}

export function Empty() {
  return (
    <Gantt start={dec(1)} end={dec(14)} locale="en" today={null}>
      <GanttTimeline />
    </Gantt>
  )
}
