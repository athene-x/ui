// Our stories and browser tests show that a component used with upstream's props renders as
// upstream's (the `…MatchesUpstream` stories) by rendering it next to a copy
// of upstream's component. A copy does not move with the next pin, so this
// test keeps each one equal to upstream's source. A copy sits between two
// comments in the stories or test file:
//
//   // upstream-replica: <file> <Name> <Name> …
//   function UpstreamName(…) { … }   (upstream's declarations, in that order)
//   // end upstream-replica
//
// <file> is upstream/base/ui/<file>.tsx and each <Name> a top-level
// declaration in it. Inside the copy only the names differ: `Name` becomes
// `UpstreamName` and `name` becomes `upstreamName`. Both sides are formatted
// with the repo's oxfmt config before they are compared, so a renamed line
// that wraps differently is still equal.
import assert from "node:assert/strict"
import { glob, readFile } from "node:fs/promises"
import path from "node:path"
import { test } from "node:test"

import { formatSource } from "./format.ts"

const packageDir = path.resolve(import.meta.dirname, "..")
const srcDir = path.join(packageDir, "src")

type Replica = {
  /** The stories file or browser test, relative to src. */
  file: string
  /** upstream/base/ui/<upstream>.tsx */
  upstream: string
  names: string[]
  /** The copy, as written between the comments. */
  text: string
}

const START = /^\/\/ upstream-replica: ([a-z0-9-]+)((?: [A-Za-z_$][\w$]*)+)\s*$/
const END = /^\/\/ end upstream-replica\s*$/

/** The marked copies in a stories file. Throws on an unclosed marker. */
function replicasIn(file: string, source: string): Replica[] {
  const replicas: Replica[] = []
  let open: { upstream: string; names: string[]; lines: string[] } | undefined
  for (const line of source.split("\n")) {
    const start = START.exec(line)
    if (start) {
      assert.equal(open, undefined, `${file}: replica inside a replica`)
      open = {
        upstream: start[1]!,
        names: start[2]!.trim().split(" "),
        lines: [],
      }
    } else if (END.test(line)) {
      assert.ok(open, `${file}: end without a start`)
      replicas.push({
        file,
        upstream: open.upstream,
        names: open.names,
        text: open.lines.join("\n"),
      })
      open = undefined
    } else if (open && line.trim() !== "// oxfmt-ignore") {
      // The marker keeps a line that renaming made too long as upstream has it.
      open.lines.push(line)
    }
  }
  assert.equal(open, undefined, `${file}: replica not closed`)
  return replicas
}

/** The top-level declarations of a source by name, each as written. */
function topLevelDeclarations(source: string): Map<string, string> {
  const boundary =
    /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\s*\*?\s*([\w$]+)|(?:const|let|var|class)\s+([\w$]+)|(?:type|interface)\s+[\w$]+|import\b|export\s*\{)/gm
  const starts = [...source.matchAll(boundary)]
  const map = new Map<string, string>()
  starts.forEach((match, index) => {
    const name = match[1] ?? match[2]
    if (name === undefined) return
    map.set(
      name,
      source
        .slice(match.index, starts[index + 1]?.index ?? source.length)
        .trim()
    )
  })
  return map
}

/** The copy with upstream's names back: `UpstreamX` to `X`, `upstreamX` to `x`. */
function withUpstreamNames(text: string): string {
  return text
    .replace(/\bUpstream([A-Z][\w$]*)/g, "$1")
    .replace(
      /\bupstream([A-Z])([\w$]*)/g,
      (_, first: string, rest: string) => `${first.toLowerCase()}${rest}`
    )
}

/** Differences between a copy and upstream's source, empty when they match. */
async function replicaProblems(
  replica: Replica,
  upstreamSource: string
): Promise<string[]> {
  const declarations = topLevelDeclarations(upstreamSource)
  const missing = replica.names.filter((name) => !declarations.has(name))
  if (missing.length > 0) {
    return [`upstream's ${replica.upstream}.tsx has no ${missing.join(", ")}`]
  }
  const ours = await formatSource(
    "replica.tsx",
    withUpstreamNames(replica.text)
  )
  const theirs = await formatSource(
    "replica.tsx",
    replica.names.map((name) => declarations.get(name)).join("\n\n")
  )
  if (ours === theirs) return []
  const a = ours.split("\n")
  const b = theirs.split("\n")
  const line = a.findIndex((text, index) => text !== b[index])
  return [
    `differs from upstream's ${replica.upstream}.tsx at line ${line + 1} of the copy:\n  ours:     ${a[line] ?? "(end)"}\n  upstream: ${b[line] ?? "(end)"}`,
  ]
}

/** The stories files and browser tests that may hold a copy, relative to src. */
async function storiesFiles(): Promise<string[]> {
  const found: string[] = []
  for (const pattern of ["**/*.stories.tsx", "**/*.browser.test.tsx"]) {
    for await (const f of glob(pattern, { cwd: srcDir })) {
      if (!f.startsWith("examples/")) found.push(f.split(path.sep).join("/"))
    }
  }
  return found
}

/**
 * `<file> <upstream> <Name…>` of every copy there was when stories began to
 * move to browser tests, with <file> relative to src and without its
 * `.stories.tsx` or `.browser.test.tsx`, so that a copy may move from one to
 * the other but not be lost on the way. A wrapper's copy goes only with its
 * `…MatchesUpstream` story when the owner's scope cut (recipe section I)
 * drops that story: badge's went in Task 1.
 */
const REPLICATED: readonly string[] = [
  "components/accordion accordion Accordion AccordionItem AccordionTrigger AccordionContent",
  "components/alert-dialog alert-dialog AlertDialog AlertDialogPortal AlertDialogOverlay AlertDialogContent AlertDialogHeader AlertDialogFooter AlertDialogTitle AlertDialogDescription AlertDialogAction AlertDialogCancel",
  "components/alert alert alertVariants Alert AlertTitle AlertDescription AlertAction",
  "components/aspect-ratio aspect-ratio AspectRatio",
  "components/attachment attachment attachmentVariants Attachment attachmentMediaVariants AttachmentMedia AttachmentContent AttachmentTitle AttachmentDescription AttachmentActions AttachmentAction AttachmentTrigger AttachmentGroup",
  "components/avatar avatar Avatar AvatarImage AvatarFallback AvatarBadge AvatarGroup AvatarGroupCount",
  "components/breadcrumb breadcrumb Breadcrumb BreadcrumbList BreadcrumbItem BreadcrumbLink BreadcrumbPage BreadcrumbSeparator BreadcrumbEllipsis",
  "components/bubble bubble BubbleGroup bubbleVariants Bubble BubbleContent bubbleReactionsVariants BubbleReactions",
  "components/button-group button-group buttonGroupVariants ButtonGroup ButtonGroupText ButtonGroupSeparator",
  "components/button button buttonVariants Button",
  "components/calendar calendar Calendar CalendarDayButton",
  "components/card card Card CardHeader CardTitle CardDescription CardAction CardContent CardFooter",
  "components/carousel carousel CarouselContext useCarousel Carousel CarouselContent CarouselItem CarouselPrevious CarouselNext",
  "components/chart chart THEMES INITIAL_DIMENSION ChartContext useChart ChartContainer ChartStyle ChartTooltipContent ChartLegendContent getPayloadConfigFromPayload",
  "components/checkbox checkbox Checkbox",
  "components/code-block code-block codeBlockVariants CodeBlock CodeBlockHeader CodeBlockTitle CodeBlockActions CodeBlockCopyButton CodeBlockContent codeBlockLineVariants CodeBlockLine CodeBlockFooter",
  "components/collapsible collapsible Collapsible CollapsibleTrigger CollapsibleContent",
  "components/combobox combobox Combobox ComboboxValue ComboboxTrigger ComboboxClear ComboboxInput ComboboxContent ComboboxList ComboboxItem ComboboxGroup ComboboxLabel ComboboxCollection ComboboxEmpty ComboboxSeparator ComboboxChips ComboboxChip ComboboxChipsInput",
  "components/command command Command CommandDialog CommandInput CommandList CommandEmpty CommandItem",
  "components/context-menu context-menu ContextMenuContent ContextMenuSubContent",
  "components/dialog dialog DialogPortal DialogOverlay DialogContent",
  "components/drawer drawer DrawerContext Drawer DrawerPortal DrawerOverlay DrawerSwipeHandle DrawerContent",
  "components/dropdown-menu dropdown-menu DropdownMenuContent DropdownMenuSubContent",
  "components/empty empty Empty EmptyHeader emptyMediaVariants EmptyMedia EmptyTitle EmptyDescription EmptyContent",
  "components/field field FieldSet FieldLegend fieldVariants Field FieldContent FieldLabel FieldDescription FieldError",
  "components/hover-card hover-card HoverCardContent",
  "components/input-group input-group InputGroup inputGroupAddonVariants InputGroupAddon inputGroupButtonVariants InputGroupButton InputGroupText InputGroupInput InputGroupTextarea",
  "components/input-otp input-otp InputOTP InputOTPGroup InputOTPSlot InputOTPSeparator",
  "components/input input Input",
  "components/item item ItemGroup ItemSeparator itemVariants Item itemMediaVariants ItemMedia ItemContent ItemTitle ItemDescription ItemActions ItemHeader ItemFooter",
  "components/kbd kbd Kbd KbdGroup",
  "components/label label Label",
  "components/marker marker markerVariants Marker MarkerIcon MarkerContent",
  "components/menubar dropdown-menu DropdownMenuContent DropdownMenuSubContent",
  "components/menubar menubar Menubar MenubarTrigger MenubarContent MenubarSubContent",
  "components/message-scroller message-scroller MessageScrollerProvider MessageScroller MessageScrollerViewport MessageScrollerContent MessageScrollerItem MessageScrollerButton",
  "components/message message MessageGroup Message MessageAvatar MessageContent MessageHeader MessageFooter",
  "components/native-select native-select NativeSelect",
  "components/navigation-menu navigation-menu NavigationMenu NavigationMenuList NavigationMenuItem navigationMenuTriggerStyle NavigationMenuTrigger NavigationMenuContent NavigationMenuPositioner NavigationMenuLink NavigationMenuIndicator",
  "components/pagination pagination Pagination PaginationContent PaginationItem PaginationLink PaginationPrevious PaginationNext PaginationEllipsis",
  "components/popover popover PopoverContent",
  "components/progress progress Progress ProgressTrack ProgressIndicator ProgressLabel ProgressValue",
  "components/questionnaire button buttonVariants Button",
  "components/questionnaire questionnaire Questionnaire QuestionnaireProgress QuestionnaireItem QuestionnaireTitle QuestionnaireDescription QuestionnaireChoices QuestionnaireChoice QuestionnaireChoiceDescription QuestionnaireInput QuestionnaireError QuestionnaireActions QuestionnairePrevious QuestionnaireSkip QuestionnaireNext QuestionnaireSubmit",
  "components/radio-group radio-group RadioGroup RadioGroupItem",
  "components/resizable resizable ResizablePanelGroup ResizablePanel ResizableHandle",
  "components/scroll-area scroll-area ScrollArea ScrollBar",
  "components/select select Select SelectGroup SelectValue SelectTrigger SelectContent SelectLabel SelectItem SelectSeparator SelectScrollUpButton SelectScrollDownButton",
  "components/separator separator Separator",
  "components/sheet sheet SheetPortal SheetOverlay SheetContent",
  "components/sidebar sidebar SIDEBAR_COOKIE_NAME SIDEBAR_COOKIE_MAX_AGE SIDEBAR_WIDTH SIDEBAR_WIDTH_MOBILE SIDEBAR_WIDTH_ICON SIDEBAR_KEYBOARD_SHORTCUT SidebarContext useSidebar SidebarProvider Sidebar SidebarTrigger SidebarRail SidebarInset sidebarMenuButtonVariants SidebarMenuButton",
  "components/skeleton skeleton Skeleton",
  "components/slider slider Slider",
  "components/spinner spinner Spinner",
  "components/switch switch Switch",
  "components/table table Table TableHeader TableBody TableFooter TableRow TableHead TableCell TableCaption",
  "components/tabs tabs Tabs tabsListVariants TabsList TabsTrigger TabsContent",
  "components/textarea textarea Textarea",
  "components/toast toast ToastProvider ToastPortal ToastViewport Toast ToastContent ToastTitle ToastDescription ToastAction ToastClose ToastIcon ToastList Toaster",
  "components/toggle-group toggle toggleVariants",
  "components/toggle-group toggle-group ToggleGroupContext ToggleGroup ToggleGroupItem",
  "components/toggle toggle toggleVariants Toggle",
  "components/tooltip tooltip TooltipContent",
  "components/trace collapsible Collapsible CollapsibleTrigger CollapsibleContent",
  "components/trace trace Trace TraceLine TraceIcon TraceTitle TraceDescription TraceCollapsible TraceCollapsibleTrigger TraceCollapsibleContent",
]

/** The REPLICATED form of a copy found in `file`. */
function replicatedEntry(replica: Replica): string {
  const stem = replica.file.replace(/\.(?:stories|browser\.test)\.tsx$/, "")
  return [stem, replica.upstream, ...replica.names].join(" ")
}

const UPSTREAM_BADGE = `import { cva } from "class-variance-authority"

const badgeVariants = cva("cn-badge inline-flex", {
  variants: { variant: { default: "cn-badge-variant-default" } },
})

function Badge({ className, variant = "default", ...props }) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
`

const COPY = `// upstream-replica: badge badgeVariants Badge
const upstreamBadgeVariants = cva("cn-badge inline-flex", {
  variants: { variant: { default: "cn-badge-variant-default" } },
})

function UpstreamBadge({ className, variant = "default", ...props }) {
  return (
    <span
      data-slot="badge"
      className={cn(upstreamBadgeVariants({ variant }), className)}
      {...props}
    />
  )
}
// end upstream-replica
`

test("a copy matches upstream's source when only the names differ", async () => {
  const [replica] = replicasIn("x.stories.tsx", COPY)
  assert.deepEqual(replica!.names, ["badgeVariants", "Badge"])
  assert.deepEqual(await replicaProblems(replica!, UPSTREAM_BADGE), [])
})

test("a copy no longer matches when upstream changes a class", async () => {
  const [replica] = replicasIn("x.stories.tsx", COPY)
  const problems = await replicaProblems(
    replica!,
    UPSTREAM_BADGE.replace("cn-badge inline-flex", "cn-badge inline-grid")
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0]!, /inline-flex/)
  assert.match(problems[0]!, /inline-grid/)
})

test("a copy names declarations upstream has", async () => {
  const [replica] = replicasIn(
    "x.stories.tsx",
    COPY.replace("badgeVariants Badge", "badgeVariants Badge BadgeGroup")
  )
  assert.deepEqual(await replicaProblems(replica!, UPSTREAM_BADGE), [
    "upstream's badge.tsx has no BadgeGroup",
  ])
})

test("every copy of upstream's code in our stories matches upstream", async () => {
  const problems: string[] = []
  const covered = new Set<string>()
  for (const file of await storiesFiles()) {
    const source = await readFile(path.join(srcDir, file), "utf8")
    const replicas = replicasIn(file, source)
    for (const replica of replicas) {
      covered.add(replica.upstream)
      const upstream = await readFile(
        path.join(packageDir, "upstream/base/ui", `${replica.upstream}.tsx`),
        "utf8"
      )
      for (const problem of await replicaProblems(replica, upstream)) {
        problems.push(`${file}: ${problem}`)
      }
    }
    // A copy outside the comments would not be checked.
    const inside = replicas.map((replica) => replica.text).join("\n")
    for (const match of source.matchAll(
      /^(?:function\s+(Upstream[A-Z][\w$]*)|const\s+(upstream[A-Z][\w$]*Variants)\b)/gm
    )) {
      const name = match[1] ?? match[2]
      if (!new RegExp(`^(?:function|const)\\s+${name}\\b`, "m").test(inside)) {
        problems.push(`${file}: ${name} is outside an upstream-replica`)
      }
    }
  }
  assert.deepEqual(problems, [])
  // The pilots each have one; a component converted later adds its own.
  for (const name of [
    "accordion",
    "alert",
    "alert-dialog",
    "aspect-ratio",
    "attachment",
    "avatar",
    "breadcrumb",
    "bubble",
    "button",
    "button-group",
    "calendar",
    "card",
    "carousel",
    "chart",
    "checkbox",
    "code-block",
    "collapsible",
    "combobox",
    "command",
    "context-menu",
    "dialog",
    "drawer",
    "dropdown-menu",
    "empty",
    "field",
    "hover-card",
    "input",
    "input-group",
    "input-otp",
    "item",
    "kbd",
    "label",
    "marker",
    "menubar",
    "message",
    "message-scroller",
    "native-select",
    "navigation-menu",
    "pagination",
    "popover",
    "progress",
    "questionnaire",
    "radio-group",
    "resizable",
    "scroll-area",
    "select",
    "separator",
    "sheet",
    "sidebar",
    "skeleton",
    "slider",
    "spinner",
    "switch",
    "table",
    "tabs",
    "textarea",
    "toast",
    "toggle",
    "toggle-group",
    "tooltip",
    "trace",
  ]) {
    assert.ok(covered.has(name), `a replica of upstream's ${name}`)
  }
})

test("replicatedEntry ignores whether the copy sits in stories or a test", () => {
  const [replica] = replicasIn("components/badge.browser.test.tsx", COPY)
  assert.equal(
    replicatedEntry(replica!),
    "components/badge badge badgeVariants Badge"
  )
  const [story] = replicasIn("components/badge.stories.tsx", COPY)
  assert.equal(replicatedEntry(story!), replicatedEntry(replica!))
})

test("replica coverage does not shrink", async () => {
  const found = new Set<string>()
  for (const file of await storiesFiles()) {
    const source = await readFile(path.join(srcDir, file), "utf8")
    for (const replica of replicasIn(file, source)) {
      found.add(replicatedEntry(replica))
    }
  }
  assert.deepEqual(
    REPLICATED.filter((entry) => !found.has(entry)),
    [],
    "a copy of upstream's code that a story had is in no story or test"
  )
})
