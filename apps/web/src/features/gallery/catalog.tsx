"use client"

// Every example the gallery shows, by component: our examples files (named
// exports) and upstream's vendored examples (default exports). Static imports,
// so the bundler sees every file; packages/ui/scripts/gallery.test.ts checks
// this list against the files and names.ts.
import type * as React from "react"

import * as AccordionExamples from "@athene-x/ui/components/accordion.examples"
import * as AlertDialogExamples from "@athene-x/ui/components/alert-dialog.examples"
import * as AlertExamples from "@athene-x/ui/components/alert.examples"
import * as AspectRatioExamples from "@athene-x/ui/components/aspect-ratio.examples"
import * as AttachmentExamples from "@athene-x/ui/components/attachment.examples"
import * as AvatarExamples from "@athene-x/ui/components/avatar.examples"
import * as BadgeExamples from "@athene-x/ui/components/badge.examples"
import * as BreadcrumbExamples from "@athene-x/ui/components/breadcrumb.examples"
import * as BubbleExamples from "@athene-x/ui/components/bubble.examples"
import * as ButtonExamples from "@athene-x/ui/components/button.examples"
import * as CalendarExamples from "@athene-x/ui/components/calendar.examples"
import * as CardExamples from "@athene-x/ui/components/card.examples"
import * as CarouselExamples from "@athene-x/ui/components/carousel.examples"
import * as ChartExamples from "@athene-x/ui/components/chart.examples"
import * as CheckboxGroupExamples from "@athene-x/ui/components/checkbox-group.examples"
import * as CheckboxExamples from "@athene-x/ui/components/checkbox.examples"
import * as CodeBlockExamples from "@athene-x/ui/components/code-block.examples"
import * as CollapsibleExamples from "@athene-x/ui/components/collapsible.examples"
import * as ComboboxExamples from "@athene-x/ui/components/combobox.examples"
import * as CommandExamples from "@athene-x/ui/components/command.examples"
import * as ContextMenuExamples from "@athene-x/ui/components/context-menu.examples"
import * as DataTableExamples from "@athene-x/ui/components/data-table.examples"
import * as DatePickerExamples from "@athene-x/ui/components/date-picker.examples"
import * as DescriptionListExamples from "@athene-x/ui/components/description-list.examples"
import * as DialogExamples from "@athene-x/ui/components/dialog.examples"
import * as DirectionExamples from "@athene-x/ui/components/direction.examples"
import * as DrawerExamples from "@athene-x/ui/components/drawer.examples"
import * as DropdownMenuExamples from "@athene-x/ui/components/dropdown-menu.examples"
import * as EmptyExamples from "@athene-x/ui/components/empty.examples"
import * as FieldExamples from "@athene-x/ui/components/field.examples"
import * as FileUploadExamples from "@athene-x/ui/components/file-upload.examples"
import * as GanttExamples from "@athene-x/ui/components/gantt.examples"
import * as HoverCardExamples from "@athene-x/ui/components/hover-card.examples"
import * as InputGroupExamples from "@athene-x/ui/components/input-group.examples"
import * as InputOtpExamples from "@athene-x/ui/components/input-otp.examples"
import * as InputExamples from "@athene-x/ui/components/input.examples"
import * as KanbanExamples from "@athene-x/ui/components/kanban.examples"
import * as KbdExamples from "@athene-x/ui/components/kbd.examples"
import * as LabelExamples from "@athene-x/ui/components/label.examples"
import * as MaskedInputExamples from "@athene-x/ui/components/masked-input.examples"
import * as MenubarExamples from "@athene-x/ui/components/menubar.examples"
import * as MessageScrollerExamples from "@athene-x/ui/components/message-scroller.examples"
import * as MessageExamples from "@athene-x/ui/components/message.examples"
import * as NativeSelectExamples from "@athene-x/ui/components/native-select.examples"
import * as NavigationMenuExamples from "@athene-x/ui/components/navigation-menu.examples"
import * as NumberFieldExamples from "@athene-x/ui/components/number-field.examples"
import * as PageHeaderExamples from "@athene-x/ui/components/page-header.examples"
import * as PaginationExamples from "@athene-x/ui/components/pagination.examples"
import * as PopoverExamples from "@athene-x/ui/components/popover.examples"
import * as ProgressExamples from "@athene-x/ui/components/progress.examples"
import * as QuestionnaireExamples from "@athene-x/ui/components/questionnaire.examples"
import * as RadioGroupExamples from "@athene-x/ui/components/radio-group.examples"
import * as ResizableExamples from "@athene-x/ui/components/resizable.examples"
import * as ScrollAreaExamples from "@athene-x/ui/components/scroll-area.examples"
import * as SelectExamples from "@athene-x/ui/components/select.examples"
import * as SheetExamples from "@athene-x/ui/components/sheet.examples"
import * as SidebarExamples from "@athene-x/ui/components/sidebar.examples"
import * as SkeletonExamples from "@athene-x/ui/components/skeleton.examples"
import * as SliderExamples from "@athene-x/ui/components/slider.examples"
import * as SpinnerExamples from "@athene-x/ui/components/spinner.examples"
import * as StepperExamples from "@athene-x/ui/components/stepper.examples"
import * as SwitchExamples from "@athene-x/ui/components/switch.examples"
import * as TableExamples from "@athene-x/ui/components/table.examples"
import * as TabsExamples from "@athene-x/ui/components/tabs.examples"
import * as TagInputExamples from "@athene-x/ui/components/tag-input.examples"
import * as TextareaExamples from "@athene-x/ui/components/textarea.examples"
import * as TimePickerExamples from "@athene-x/ui/components/time-picker.examples"
import * as TimelineExamples from "@athene-x/ui/components/timeline.examples"
import * as ToggleExamples from "@athene-x/ui/components/toggle.examples"
import * as TooltipExamples from "@athene-x/ui/components/tooltip.examples"
import * as TraceExamples from "@athene-x/ui/components/trace.examples"
import AccordionExample from "@athene-x/ui/examples/accordion-example"
import AlertDialogExample from "@athene-x/ui/examples/alert-dialog-example"
import AlertExample from "@athene-x/ui/examples/alert-example"
import AttachmentExample from "@athene-x/ui/examples/attachment-example"
import AvatarExample from "@athene-x/ui/examples/avatar-example"
import BadgeExample from "@athene-x/ui/examples/badge-example"
import BubbleExample from "@athene-x/ui/examples/bubble-example"
import ButtonExample from "@athene-x/ui/examples/button-example"
import ButtonGroupExample from "@athene-x/ui/examples/button-group-example"
import CalendarExample from "@athene-x/ui/examples/calendar-example"
import CardExample from "@athene-x/ui/examples/card-example"
import CarouselExample from "@athene-x/ui/examples/carousel-example"
import ChartExample from "@athene-x/ui/examples/chart-example"
import CheckboxExample from "@athene-x/ui/examples/checkbox-example"
import CollapsibleExample from "@athene-x/ui/examples/collapsible-example"
import ComboboxExample from "@athene-x/ui/examples/combobox-example"
import CommandExample from "@athene-x/ui/examples/command-example"
import ContextMenuExample from "@athene-x/ui/examples/context-menu-example"
import DialogExample from "@athene-x/ui/examples/dialog-example"
import DrawerExample from "@athene-x/ui/examples/drawer-example"
import DropdownMenuExample from "@athene-x/ui/examples/dropdown-menu-example"
import EmptyExample from "@athene-x/ui/examples/empty-example"
import FieldExample from "@athene-x/ui/examples/field-example"
import HoverCardExample from "@athene-x/ui/examples/hover-card-example"
import InputExample from "@athene-x/ui/examples/input-example"
import InputGroupExample from "@athene-x/ui/examples/input-group-example"
import InputOtpExample from "@athene-x/ui/examples/input-otp-example"
import KbdExample from "@athene-x/ui/examples/kbd-example"
import LabelExample from "@athene-x/ui/examples/label-example"
import MarkerExample from "@athene-x/ui/examples/marker-example"
import MenubarExample from "@athene-x/ui/examples/menubar-example"
import NativeSelectExample from "@athene-x/ui/examples/native-select-example"
import PaginationExample from "@athene-x/ui/examples/pagination-example"
import PopoverExample from "@athene-x/ui/examples/popover-example"
import ProgressExample from "@athene-x/ui/examples/progress-example"
import QuestionnaireExample from "@athene-x/ui/examples/questionnaire-example"
import RadioGroupExample from "@athene-x/ui/examples/radio-group-example"
import ResizableExample from "@athene-x/ui/examples/resizable-example"
import SelectExample from "@athene-x/ui/examples/select-example"
import SeparatorExample from "@athene-x/ui/examples/separator-example"
import SheetExample from "@athene-x/ui/examples/sheet-example"
import SidebarExample from "@athene-x/ui/examples/sidebar-example"
import SidebarFloatingExample from "@athene-x/ui/examples/sidebar-floating-example"
import SidebarIconExample from "@athene-x/ui/examples/sidebar-icon-example"
import SidebarInsetExample from "@athene-x/ui/examples/sidebar-inset-example"
import SkeletonExample from "@athene-x/ui/examples/skeleton-example"
import SliderExample from "@athene-x/ui/examples/slider-example"
import SonnerExample from "@athene-x/ui/examples/sonner-example"
import SpinnerExample from "@athene-x/ui/examples/spinner-example"
import SwitchExample from "@athene-x/ui/examples/switch-example"
import TableExample from "@athene-x/ui/examples/table-example"
import TabsExample from "@athene-x/ui/examples/tabs-example"
import TextareaExample from "@athene-x/ui/examples/textarea-example"
import ToastExample from "@athene-x/ui/examples/toast-example"
import ToggleExample from "@athene-x/ui/examples/toggle-example"
import ToggleGroupExample from "@athene-x/ui/examples/toggle-group-example"
import TooltipExample from "@athene-x/ui/examples/tooltip-example"

type Entry = {
  ours: Record<string, React.ComponentType>
  upstream: React.ComponentType[]
}

// prettier-ignore
export const catalog: Record<string, Entry> = {
  accordion: { ours: AccordionExamples, upstream: [AccordionExample] },
  alert: { ours: AlertExamples, upstream: [AlertExample] },
  "alert-dialog": { ours: AlertDialogExamples, upstream: [AlertDialogExample] },
  "aspect-ratio": { ours: AspectRatioExamples, upstream: [] },
  attachment: { ours: AttachmentExamples, upstream: [AttachmentExample] },
  avatar: { ours: AvatarExamples, upstream: [AvatarExample] },
  badge: { ours: BadgeExamples, upstream: [BadgeExample] },
  breadcrumb: { ours: BreadcrumbExamples, upstream: [] },
  bubble: { ours: BubbleExamples, upstream: [BubbleExample] },
  button: { ours: ButtonExamples, upstream: [ButtonExample] },
  "button-group": { ours: {}, upstream: [ButtonGroupExample] },
  calendar: { ours: CalendarExamples, upstream: [CalendarExample] },
  card: { ours: CardExamples, upstream: [CardExample] },
  carousel: { ours: CarouselExamples, upstream: [CarouselExample] },
  chart: { ours: ChartExamples, upstream: [ChartExample] },
  checkbox: { ours: CheckboxExamples, upstream: [CheckboxExample] },
  "checkbox-group": { ours: CheckboxGroupExamples, upstream: [] },
  "code-block": { ours: CodeBlockExamples, upstream: [] },
  collapsible: { ours: CollapsibleExamples, upstream: [CollapsibleExample] },
  combobox: { ours: ComboboxExamples, upstream: [ComboboxExample] },
  command: { ours: CommandExamples, upstream: [CommandExample] },
  "context-menu": { ours: ContextMenuExamples, upstream: [ContextMenuExample] },
  "data-table": { ours: DataTableExamples, upstream: [] },
  "date-picker": { ours: DatePickerExamples, upstream: [] },
  "description-list": { ours: DescriptionListExamples, upstream: [] },
  dialog: { ours: DialogExamples, upstream: [DialogExample] },
  direction: { ours: DirectionExamples, upstream: [] },
  drawer: { ours: DrawerExamples, upstream: [DrawerExample] },
  "dropdown-menu": { ours: DropdownMenuExamples, upstream: [DropdownMenuExample] },
  empty: { ours: EmptyExamples, upstream: [EmptyExample] },
  field: { ours: FieldExamples, upstream: [FieldExample] },
  "file-upload": { ours: FileUploadExamples, upstream: [] },
  gantt: { ours: GanttExamples, upstream: [] },
  "hover-card": { ours: HoverCardExamples, upstream: [HoverCardExample] },
  input: { ours: InputExamples, upstream: [InputExample] },
  "input-group": { ours: InputGroupExamples, upstream: [InputGroupExample] },
  "input-otp": { ours: InputOtpExamples, upstream: [InputOtpExample] },
  kanban: { ours: KanbanExamples, upstream: [] },
  kbd: { ours: KbdExamples, upstream: [KbdExample] },
  label: { ours: LabelExamples, upstream: [LabelExample] },
  marker: { ours: {}, upstream: [MarkerExample] },
  "masked-input": { ours: MaskedInputExamples, upstream: [] },
  menubar: { ours: MenubarExamples, upstream: [MenubarExample] },
  message: { ours: MessageExamples, upstream: [] },
  "message-scroller": { ours: MessageScrollerExamples, upstream: [] },
  "native-select": { ours: NativeSelectExamples, upstream: [NativeSelectExample] },
  "navigation-menu": { ours: NavigationMenuExamples, upstream: [] },
  "number-field": { ours: NumberFieldExamples, upstream: [] },
  "page-header": { ours: PageHeaderExamples, upstream: [] },
  pagination: { ours: PaginationExamples, upstream: [PaginationExample] },
  popover: { ours: PopoverExamples, upstream: [PopoverExample] },
  progress: { ours: ProgressExamples, upstream: [ProgressExample] },
  questionnaire: { ours: QuestionnaireExamples, upstream: [QuestionnaireExample] },
  "radio-group": { ours: RadioGroupExamples, upstream: [RadioGroupExample] },
  resizable: { ours: ResizableExamples, upstream: [ResizableExample] },
  "scroll-area": { ours: ScrollAreaExamples, upstream: [] },
  select: { ours: SelectExamples, upstream: [SelectExample] },
  separator: { ours: {}, upstream: [SeparatorExample] },
  sheet: { ours: SheetExamples, upstream: [SheetExample] },
  sidebar: { ours: SidebarExamples, upstream: [SidebarExample, SidebarFloatingExample, SidebarIconExample, SidebarInsetExample] },
  skeleton: { ours: SkeletonExamples, upstream: [SkeletonExample] },
  slider: { ours: SliderExamples, upstream: [SliderExample] },
  sonner: { ours: {}, upstream: [SonnerExample] },
  spinner: { ours: SpinnerExamples, upstream: [SpinnerExample] },
  stepper: { ours: StepperExamples, upstream: [] },
  switch: { ours: SwitchExamples, upstream: [SwitchExample] },
  table: { ours: TableExamples, upstream: [TableExample] },
  tabs: { ours: TabsExamples, upstream: [TabsExample] },
  "tag-input": { ours: TagInputExamples, upstream: [] },
  textarea: { ours: TextareaExamples, upstream: [TextareaExample] },
  "time-picker": { ours: TimePickerExamples, upstream: [] },
  timeline: { ours: TimelineExamples, upstream: [] },
  toast: { ours: {}, upstream: [ToastExample] },
  toggle: { ours: ToggleExamples, upstream: [ToggleExample] },
  "toggle-group": { ours: {}, upstream: [ToggleGroupExample] },
  tooltip: { ours: TooltipExamples, upstream: [TooltipExample] },
  trace: { ours: TraceExamples, upstream: [] },
}
