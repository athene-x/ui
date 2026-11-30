# Gantt: design

Status: reviewed by a builder check, waiting for approval. Component: `packages/ui/src/components/gantt.tsx`.

## Intent

Apps need to show **when things happen and who does them**: a project's tasks over the coming weeks, or each person's workload. The user's words: "show a timeline of the items I put in, including the actor". What goes on each bar must be up to the app, the same way Kanban cards are.

Success: an app can put a schedule on a page in a few lines, show the person responsible on each bar or row, and read it in Thai, with a keyboard or screen reader, and on a narrow screen.

## Goals

- Rows of items on a time axis. Each item has a start and an end date.
- One model covers both layouts the user wanted:
  - **Task view:** one row per task, one bar per row, with the actor on the bar or the row label.
  - **People view:** one row per person, several bars per row. Overlapping bars stack into extra lanes inside the row.
- An **optional pinned list** on the left. It shows row labels and stays in place while the timeline scrolls sideways. Leave it out and the timeline stands alone.
- Bar and row-label content is fully custom (children), like `KanbanCard`.
- Groups of rows with a header, such as by project, that can be collapsed.
- `scale`: `day`, `week` or `month`.
- A "today" line, shaded weekends (in the day scale), and a sticky header while scrolling down.
- Thai through `locale`: month and day names, and Buddhist-era years, matching DatePicker.
- Bars are buttons when they have `onClick`, such as opening a Popover or Sheet with details.

## Non-goals (this round)

- Dragging or resizing bars to reschedule. Leave room for it: bar position must come from one function of `(start, end)`, so a drag can later preview new dates through the same path.
- Dependency arrows between tasks.
- Zoom by pinch or wheel. Changing `scale` is the zoom.
- Times of day (hour scale). Dates only.
- Virtualizing thousands of rows.

## Anti-goals

- Hardcoded English or Gregorian-only dates: every visible string is a `*Label` prop or comes from `Intl`.
- Something that only works at one width: it must scroll, not squash.
- A bar whose only content is colour: every bar has a text name and its dates as text for screen readers.
- A new npm dependency. `date-fns` is already in `packages/ui`.

## Constraints

- The house rules in `AGENTS.md` apply: sizing (14px text, controls `h-9`), theme tokens (`--surface-*` for the container, `--popup-shadow` only for popups), `render` and `className` conventions, `*Label` props with English defaults, stories with `play` tests in each theme and dark mode, a registry entry and use in the demo app.
- `"use client"` only where needed. Measuring the scroll position and collapsing groups need it. The date maths does not, so it goes in `src/lib/gantt.ts`, which server code can use (the same split as `lib/mask.ts`).
- Dates are passed as `Date` objects and compared at day precision in local time. An end date is **inclusive**: a task from 3 to 5 March covers three days.

## Approaches considered

1. **CSS grid per row with column spans (chosen).** Every scale has **one grid track per day**. A bar's position is `grid-column: start / end`, accurate to the day. The scale only changes the day width and how the header groups days. Text stays crisp, layout is plain CSS, it prints and zooms with the browser, and it's easy to test with `getBoundingClientRect`. Lanes for overlaps are grid rows inside the row.
2. Absolute positioning in pixels. It's flexible for future dragging, but every width and offset is calculated in JS, and it breaks with browser zoom unless it's re-measured.
3. SVG or canvas. Good for very large charts, but bars wouldn't be real DOM elements, so no custom React children, no focus and no screen reader support. That rules it out.

Approach 1 also works for future dragging: a drag maps the pointer to a day track, which converts back to a date.

**Day precision in every scale (builder's call, open to change).** Bars never snap to whole weeks or months. Snapping would make a one-day task look like it takes a whole month, and push two short tasks in the same week into separate lanes. The header for `week` and `month` spans its 7 days, or that month's 28–31 days. `start` and `end` are not widened to whole weeks or months: the chart shows exactly the range it was given.

## API (decided with the user, names may be refined)

```tsx
<Gantt
  start={new Date(2026, 11, 1)}
  end={new Date(2026, 11, 31)}
  scale="day"            // "day" | "week" | "month"
  locale="th"            // Intl.LocalesArgument, as in DatePicker
  today={new Date()}     // optional; default is the real today, hidden when out of range
>
  <GanttList title="Tasks" />           {/* optional pinned list */}
  <GanttTimeline>
    <GanttGroup label="Website">          {/* optional */}
      <GanttRow id="r1" label={<>Design login <Avatar …/></>}>
        <GanttBar id="b1" start={…} end={…} label="Design login" onClick={…}>
          {/* any content: title, actor avatar, progress */}
        </GanttBar>
      </GanttRow>
    </GanttGroup>
  </GanttTimeline>
</Gantt>
```

- `GanttRow` `label` renders in `GanttList` when it's present. Without a list, the row label is only an accessible name, so make the bar content say what it is.
- `GanttBar` `label` (string) is its accessible name. The component appends the dates as text ("Design login, 3–5 Dec 2026").
- `GanttBar` takes `tone` (the Badge tones) for colour, plus `className`.
- Items that start before `start` or end after `end` are clipped, with an edge marker so it's visible they continue.
- An item without an `end` is treated as one day, with a dev warning, because a missing end is usually a data bug.
- `end` before `start` triggers a dev warning, and the bar renders as one day at `start`.

## Behaviour

- **Scrolling:** one scroll container. The header row sticks to the top. `GanttList` sticks to the left. On first render the view scrolls so `today` is in view, or `start` if today is out of range.
- **Narrow screens:** the list takes at most 40% of the width and truncates labels, which show in full in a Tooltip or a `title` attribute. The timeline scrolls.
- **Lanes:** within a row, bars are placed greedily into the first lane where they don't overlap, in start-date order. The row grows by one bar height per lane.
- **Keyboard:** bars with `onClick` are buttons in the tab order, in row order. Bars without `onClick` are not focusable, and the row is a list item a screen reader can read.
- **Screen readers:** the structure is a list of rows, each with a list of bars. Each bar reads as its name plus its dates. The scale header is hidden from screen readers because the dates are in each bar.
- **Empty:** no rows shows `emptyLabel` ("No items"). A row with no bars shows just its label.
- **Long content:** bar text truncates inside the bar. Bars too short for their text show only the start of it, and the accessible name still has all of it.
- **Motion:** none, apart from collapsing groups, which respects `motion-reduce`.

## Sizing and tokens

- Day width: 40px in `day`, 16px in `week` (112px a week), 4px in `month` (about 120px a month). Override it with a `--gantt-day` CSS variable.
- **Height (builder's call):** there's one scroll container, so the sticky header only works when the Gantt itself scrolls down. By default it grows with its rows up to `max-h-[min(70dvh,40rem)]`, then scrolls inside. Apps change that with `className` (such as `h-full` in a full-page layout). A short chart is only as tall as its rows.
- Row height fits one bar of `h-8` plus padding, like `h-9` controls. Each extra lane adds the same amount.
- Container: `--surface-border-width`, `--surface-shadow`. Bars: the Badge tone colours, `--control-font-weight` for bar text, and a focus ring. No new tokens unless a theme needs a different bar look, in which case add `--gantt-bar-radius` with the current radius as its default.

## Translatable text

`listTitle` (or the `GanttList` `title`), `emptyLabel`, `todayLabel` (the line's accessible label), and `continuesBeforeLabel` / `continuesAfterLabel` for clipped edges. Date text comes from `Intl.DateTimeFormat(locale)`.

## Demo app

Add a **Schedule** view to `/tasks` that shows the same tasks as the board on a timeline, with a switch between the task view and the people view. It reuses the board's tasks with added dates and a Badge or Avatar for the actor. The tasks state moves up from `task-board.tsx` to a parent, so a move on the board shows on the schedule (builder's call).

## Left to the builder

- Exact part names beyond those above, file layout inside `gantt.tsx`, and how the lane algorithm is written.
- Header format per scale (for example "Mon 1" or "1" for days), as long as it comes from `Intl` and follows `locale`.
- Whether `GanttList` uses Resizable for a draggable split. Not required this round.
