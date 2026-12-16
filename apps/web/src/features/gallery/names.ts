// The gallery's components and the ids of their examples, server-safe (no
// imports) so the routes can list them. The ids are the export names of our
// examples files and `<Name>Example` for upstream's, in catalog.tsx's order;
// packages/ui/scripts/gallery.test.ts keeps the two files in step.

export type GalleryEntry = {
  ours: readonly string[]
  upstream: readonly string[]
}

export const galleryExamples: Record<string, GalleryEntry> = {
  accordion: {
    ours: ["Outline", "InCard"],
    upstream: ["AccordionExample"],
  },
  alert: {
    ours: ["Variants", "Compact"],
    upstream: ["AlertExample"],
  },
  "alert-dialog": {
    ours: ["Destructive", "Compact"],
    upstream: ["AlertDialogExample"],
  },
  "aspect-ratio": {
    ours: ["Default"],
    upstream: [],
  },
  attachment: {
    ours: ["StatusLabels"],
    upstream: ["AttachmentExample"],
  },
  avatar: {
    ours: ["BadgeVariants"],
    upstream: ["AvatarExample"],
  },
  badge: {
    ours: ["Appearances", "Colors", "WithIcon", "Small"],
    upstream: ["BadgeExample"],
  },
  breadcrumb: {
    ours: ["Collapsed"],
    upstream: [],
  },
  bubble: {
    ours: ["Compact"],
    upstream: ["BubbleExample"],
  },
  button: {
    ours: ["Colors", "WithIcons", "Loading", "AsLink"],
    upstream: ["ButtonExample"],
  },
  "button-group": {
    ours: [],
    upstream: ["ButtonGroupExample"],
  },
  calendar: {
    ours: ["Sizes"],
    upstream: ["CalendarExample"],
  },
  card: {
    ours: ["Destructive", "Muted", "Clickable"],
    upstream: ["CardExample"],
  },
  carousel: {
    ours: ["WithStatus"],
    upstream: ["CarouselExample"],
  },
  chart: {
    ours: ["LoadingAndEmpty", "CompactTooltip", "LegendLabels"],
    upstream: ["ChartExample"],
  },
  checkbox: {
    ours: ["Sizes", "Indeterminate"],
    upstream: ["CheckboxExample"],
  },
  "checkbox-group": {
    ours: ["InFieldSet", "Horizontal", "SelectAll", "Invalid", "Disabled"],
    upstream: [],
  },
  "code-block": {
    ours: ["WithHeader", "Diff"],
    upstream: [],
  },
  collapsible: {
    ours: ["Outline", "WithIndicator"],
    upstream: ["CollapsibleExample"],
  },
  combobox: {
    ours: ["Sizes", "ChipSizes", "Loading", "Empty"],
    upstream: ["ComboboxExample"],
  },
  command: {
    ours: ["Compact", "Empty", "Loading", "InDialog"],
    upstream: ["CommandExample"],
  },
  "context-menu": {
    ours: ["Compact"],
    upstream: ["ContextMenuExample"],
  },
  "data-table": {
    ours: [
      "Default",
      "SelectableRows",
      "Small",
      "Loading",
      "Empty",
      "ClickableRows",
      "PinnedColumns",
      "NumberedPagination",
    ],
    upstream: [],
  },
  "date-picker": {
    ours: [
      "Basic",
      "InField",
      "Range",
      "WithTime",
      "RangeWithTime",
      "Sizes",
      "Locale",
      "Invalid",
      "Disabled",
      "Open",
      "OpenRangeWithTime",
    ],
    upstream: [],
  },
  "description-list": {
    ours: ["Default", "Vertical", "Divided", "Small", "EmptyValues", "InCard"],
    upstream: [],
  },
  dialog: {
    ours: ["ScrollingBody", "Wide", "Compact"],
    upstream: ["DialogExample"],
  },
  direction: {
    ours: ["RightToLeft"],
    upstream: [],
  },
  drawer: {
    ours: ["WithCloseButton", "Compact"],
    upstream: ["DrawerExample"],
  },
  "dropdown-menu": {
    ours: ["Compact"],
    upstream: ["DropdownMenuExample"],
  },
  empty: {
    ours: ["Outline", "Compact"],
    upstream: ["EmptyExample"],
  },
  field: {
    ours: [
      "Validation",
      "ServerErrors",
      "Disabled",
      "RadioItems",
      "SectionText",
    ],
    upstream: ["FieldExample"],
  },
  "file-upload": {
    ours: [
      "Basic",
      "SingleFile",
      "Small",
      "InField",
      "Items",
      "Workflow",
      "Invalid",
      "Disabled",
    ],
    upstream: [],
  },
  gantt: {
    ours: [
      "Basic",
      "Workload",
      "Colors",
      "Progress",
      "ClickableBars",
      "Baseline",
      "Markers",
      "WithList",
      "WithToolbar",
      "TodayOutOfRange",
      "Groups",
      "ManyRows",
      "DaysOff",
      "WeekScale",
      "QuarterScale",
      "Thai",
      "Empty",
    ],
    upstream: [],
  },
  "hover-card": {
    ours: ["Compact"],
    upstream: ["HoverCardExample"],
  },
  input: {
    ours: ["Sizes"],
    upstream: ["InputExample"],
  },
  "input-group": {
    ours: ["Sizes", "ButtonSizes", "LabelAddOn"],
    upstream: ["InputGroupExample"],
  },
  "input-otp": {
    ours: ["Sizes", "WithCodeLabel"],
    upstream: ["InputOtpExample"],
  },
  kanban: {
    ours: ["Basic", "DisabledColumn", "WithHandle", "LockedCard"],
    upstream: [],
  },
  kbd: {
    ours: ["Sizes"],
    upstream: ["KbdExample"],
  },
  label: {
    ours: ["Disabled", "WrappingAControl"],
    upstream: ["LabelExample"],
  },
  marker: {
    ours: [],
    upstream: ["MarkerExample"],
  },
  "masked-input": {
    ours: ["Presets", "CustomMask", "InField", "Sizes", "Invalid", "Disabled"],
    upstream: [],
  },
  menubar: {
    ours: ["Sizes", "Compact"],
    upstream: ["MenubarExample"],
  },
  message: {
    ours: ["Conversation", "Sending"],
    upstream: [],
  },
  "message-scroller": {
    ours: ["Outline", "Empty"],
    upstream: [],
  },
  "native-select": {
    ours: ["Sizes", "List"],
    upstream: ["NativeSelectExample"],
  },
  "navigation-menu": {
    ours: ["Default"],
    upstream: [],
  },
  "number-field": {
    ours: [
      "Basic",
      "InField",
      "Bounds",
      "Format",
      "Sizes",
      "Invalid",
      "Disabled",
    ],
    upstream: [],
  },
  "page-header": {
    ours: [
      "Default",
      "WithActions",
      "WithBreadcrumb",
      "Narrow",
      "SectionHeading",
    ],
    upstream: [],
  },
  pagination: {
    ours: ["IconOnly", "FirstPage", "Loading"],
    upstream: ["PaginationExample"],
  },
  popover: {
    ours: ["WithCloseButton", "Compact"],
    upstream: ["PopoverExample"],
  },
  progress: {
    ours: ["Variants", "Sizes"],
    upstream: ["ProgressExample"],
  },
  questionnaire: {
    ours: ["Outline", "Compact", "SubmitLoading"],
    upstream: ["QuestionnaireExample"],
  },
  "radio-group": {
    ours: ["Horizontal", "Large"],
    upstream: ["RadioGroupExample"],
  },
  resizable: {
    ours: ["Outline"],
    upstream: ["ResizableExample"],
  },
  "scroll-area": {
    ours: ["Vertical", "Horizontal", "Both"],
    upstream: [],
  },
  select: {
    ours: ["Sizes", "EmptyList"],
    upstream: ["SelectExample"],
  },
  separator: {
    ours: [],
    upstream: ["SeparatorExample"],
  },
  sheet: {
    ours: ["ScrollingBody", "Compact", "WithoutOverlay"],
    upstream: ["SheetExample"],
  },
  sidebar: {
    ours: ["CustomWidth", "CustomIconWidth"],
    upstream: [
      "SidebarExample",
      "SidebarFloatingExample",
      "SidebarIconExample",
      "SidebarInsetExample",
    ],
  },
  skeleton: {
    ours: ["Shapes"],
    upstream: ["SkeletonExample"],
  },
  slider: {
    ours: ["Default", "Range", "Large"],
    upstream: ["SliderExample"],
  },
  sonner: {
    ours: [],
    upstream: ["SonnerExample"],
  },
  spinner: {
    ours: ["Sizes", "InButton"],
    upstream: ["SpinnerExample"],
  },
  stepper: {
    ours: [
      "Default",
      "Vertical",
      "Sizes",
      "WithDescription",
      "Wizard",
      "StatusFlow",
      "WithError",
      "NonLinear",
      "CustomIcon",
      "ManySteps",
    ],
    upstream: [],
  },
  switch: {
    ours: ["Sizes"],
    upstream: ["SwitchExample"],
  },
  table: {
    ours: ["Striped", "Compact"],
    upstream: ["TableExample"],
  },
  tabs: {
    ours: ["Sizes"],
    upstream: ["TabsExample"],
  },
  "tag-input": {
    ours: ["Basic", "InField", "Limit", "Sizes", "Invalid", "Disabled"],
    upstream: [],
  },
  textarea: {
    ours: ["Sizes", "FixedHeight"],
    upstream: ["TextareaExample"],
  },
  "time-picker": {
    ours: ["Basic", "Limits", "Sizes", "Invalid", "Disabled"],
    upstream: [],
  },
  timeline: {
    ours: ["Default", "Variants", "WithAvatars", "Small", "ExtraContent"],
    upstream: [],
  },
  toast: {
    ours: [],
    upstream: ["ToastExample"],
  },
  toggle: {
    ours: ["IconSizes", "IconsInAGroup"],
    upstream: ["ToggleExample"],
  },
  "toggle-group": {
    ours: [],
    upstream: ["ToggleGroupExample"],
  },
  tooltip: {
    ours: ["Compact"],
    upstream: ["TooltipExample"],
  },
  trace: {
    ours: ["Default", "StatusLabels", "Outline"],
    upstream: [],
  },
}

export const galleryNames: string[] = Object.keys(galleryExamples)

/** The heading of a gallery entry: "data-table" is "Data table". */
export function galleryTitle(name: string): string {
  const words = name.replaceAll("-", " ")
  return words.charAt(0).toUpperCase() + words.slice(1)
}
