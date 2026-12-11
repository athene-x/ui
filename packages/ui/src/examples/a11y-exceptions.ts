// Story name -> axe rule ids turned off for that story in upstream.stories.tsx.
// Only for failures in upstream's own components or examples, which we do not
// patch (D5): each comment names the rule, the style(s) where it fails and the
// failing selector(s). The Example scaffold's title is excluded from axe for
// every story in .storybook/preview.tsx, so it never appears here.
export const a11yExceptions: Record<string, string[]> = {
  // color-contrast (all styles): button[data-slot="alert-dialog-trigger"]
  AlertDialogLight: ["color-contrast"],
  // color-contrast (all styles): div[data-slot="alert-description"], p, a[href="#"], li:nth-child(1), li:nth-child(2), li:nth-child(3)
  AlertLight: ["color-contrast"],
  // color-contrast (all styles): span[data-slot="attachment-description"]
  AttachmentLight: ["color-contrast"],
  // color-contrast (all styles): span[data-slot="attachment-description"]
  AttachmentDark: ["color-contrast"],
  // color-contrast (all styles): span[data-slot="avatar-fallback"], div[data-slot="avatar-group-count"]
  AvatarLight: ["color-contrast"],
  // color-contrast (all styles): span[data-slot="badge"], a[data-slot="badge"]
  BadgeLight: ["color-contrast"],
  // color-contrast (all styles): span[data-slot="badge"]
  BadgeDark: ["color-contrast"],
  // color-contrast (all styles): div[data-slot="bubble-content"], button[data-slot="collapsible-trigger"]
  BubbleLight: ["color-contrast"],
  // button-name (all styles): button[data-slot="button"]
  // color-contrast (all styles): button[data-slot="button"]
  ButtonLight: ["button-name", "color-contrast"],
  // button-name (all styles): button[data-slot="button"]
  ButtonDark: ["button-name"],
  // button-name (all styles): button[data-slot="dropdown-menu-trigger"], button[data-slot="select-trigger"], button[data-slot="button"]
  // label (all styles): input[data-slot="input"]
  // color-contrast (maia, luma, rhea): div[data-slot="input-group-addon"]
  ButtonGroupLight: ["button-name", "label", "color-contrast"],
  // button-name (all styles): button[data-slot="dropdown-menu-trigger"], button[data-slot="select-trigger"], button[data-slot="button"]
  // label (all styles): input[data-slot="input"]
  ButtonGroupDark: ["button-name", "label"],
  // label-content-name-mismatch (all styles): button[data-slot="button"]
  // landmark-unique (all styles): nav[aria-label="Navigation bar"]
  // scope-attr-valid (all styles): td[role="rowheader"]
  CalendarLight: [
    "label-content-name-mismatch",
    "landmark-unique",
    "scope-attr-valid",
  ],
  // label-content-name-mismatch (all styles): button[data-slot="button"]
  // landmark-unique (all styles): nav[aria-label="Navigation bar"]
  // scope-attr-valid (all styles): td[role="rowheader"]
  CalendarDark: [
    "label-content-name-mismatch",
    "landmark-unique",
    "scope-attr-valid",
  ],
  // color-contrast (all styles): span[data-slot="avatar-fallback"], div[data-slot="avatar-group-count"]
  // scrollable-region-focusable (all styles): .max-h-48
  CardLight: ["color-contrast", "scrollable-region-focusable"],
  // scrollable-region-focusable (all styles): .max-h-48
  CardDark: ["scrollable-region-focusable"],
  // landmark-unique (all styles): div[data-slot="carousel"]
  CarouselLight: ["landmark-unique"],
  // landmark-unique (all styles): div[data-slot="carousel"]
  CarouselDark: ["landmark-unique"],
  // aria-toggle-field-name (all styles): span[data-slot="checkbox"]
  // color-contrast (all styles): p[data-slot="field-description"]
  // empty-table-header (all styles): th[data-slot="table-head"]
  CheckboxLight: [
    "aria-toggle-field-name",
    "color-contrast",
    "empty-table-header",
  ],
  // aria-toggle-field-name (all styles): span[data-slot="checkbox"]
  // empty-table-header (all styles): th[data-slot="table-head"]
  CheckboxDark: ["aria-toggle-field-name", "empty-table-header"],
  // button-name (all styles): button[data-slot="collapsible-trigger"]
  CollapsibleLight: ["button-name"],
  // button-name (all styles): button[data-slot="collapsible-trigger"]
  CollapsibleDark: ["button-name"],
  // button-name (all styles): button[data-slot="input-group-button"], button[data-slot="combobox-clear"], button[data-slot="combobox-trigger"], button[data-slot="combobox-chip-remove"], button[data-slot="select-trigger"]
  // label (all styles): input[data-slot="combobox-chip-input"]
  // color-contrast (maia, luma, rhea): span[data-slot="select-value"], button[data-slot="button"]
  ComboboxLight: ["button-name", "label", "color-contrast"],
  // button-name (all styles): button[data-slot="input-group-button"], button[data-slot="combobox-clear"], button[data-slot="combobox-trigger"], button[data-slot="combobox-chip-remove"], button[data-slot="select-trigger"]
  // label (all styles): input[data-slot="combobox-chip-input"]
  ComboboxDark: ["button-name", "label"],
  // aria-required-children (all styles): div[data-slot="command-list"]
  CommandLight: ["aria-required-children"],
  // aria-required-children (all styles): div[data-slot="command-list"]
  CommandDark: ["aria-required-children"],
  // color-contrast (all styles): div[data-slot="empty-description"], a[data-slot="button"]
  EmptyLight: ["color-contrast"],
  // color-contrast (all styles): label[data-slot="field-label"], span[data-slot="select-value"], select[data-slot="native-select"]
  // label (all styles): input[type="range"]
  FieldLight: ["color-contrast", "label"],
  // label (all styles): input[type="range"]
  FieldDark: ["label"],
  // button-name (all styles): button[data-slot="select-trigger"]
  // select-name (all styles): select[data-slot="native-select"]
  InputLight: ["button-name", "select-name"],
  // button-name (all styles): button[data-slot="select-trigger"]
  // select-name (all styles): select[data-slot="native-select"]
  InputDark: ["button-name", "select-name"],
  // aria-command-name (all styles): div[data-slot="popover-trigger"]
  // button-name (all styles): button[data-slot="button"], button[data-slot="tooltip-trigger"]
  // color-contrast (all styles): kbd[data-slot="kbd"], div[data-slot="input-group-addon"], span, label[data-slot="field-label"], button[data-slot="button"], button[data-slot="dropdown-menu-trigger"], .font-mono
  // label (all styles): input[data-slot="input-group-control"]
  // nested-interactive (all styles): div[data-slot="popover-trigger"]
  InputGroupLight: [
    "aria-command-name",
    "button-name",
    "color-contrast",
    "label",
    "nested-interactive",
  ],
  // aria-command-name (all styles): div[data-slot="popover-trigger"]
  // button-name (all styles): button[data-slot="button"], button[data-slot="tooltip-trigger"]
  // color-contrast (all styles): p[data-slot="field-description"], div[data-slot="input-group-addon"]
  // label (all styles): input[data-slot="input-group-control"]
  // nested-interactive (all styles): div[data-slot="popover-trigger"]
  InputGroupDark: [
    "aria-command-name",
    "button-name",
    "color-contrast",
    "label",
    "nested-interactive",
  ],
  // button-name (all styles): button[data-slot="tooltip-trigger"]
  // color-contrast (all styles): kbd[data-slot="kbd"], samp
  // label (all styles): input[data-slot="input-group-control"]
  KbdLight: ["button-name", "color-contrast", "label"],
  // button-name (all styles): button[data-slot="tooltip-trigger"]
  // label (all styles): input[data-slot="input-group-control"]
  KbdDark: ["button-name", "label"],
  // select-name (all styles): select[data-slot="native-select"]
  NativeSelectLight: ["select-name"],
  // select-name (all styles): select[data-slot="native-select"]
  NativeSelectDark: ["select-name"],
  // landmark-unique (all styles): nav[data-slot="pagination"]
  PaginationLight: ["landmark-unique"],
  // landmark-unique (all styles): nav[data-slot="pagination"]
  PaginationDark: ["landmark-unique"],
  // aria-progressbar-name (all styles): div[data-slot="progress"]
  // aria-required-children (all styles): div[data-slot="item-group"]
  // label (all styles): input[type="range"]
  ProgressLight: ["aria-progressbar-name", "aria-required-children", "label"],
  // aria-progressbar-name (all styles): div[data-slot="progress"]
  // aria-required-children (all styles): div[data-slot="item-group"]
  // label (all styles): input[type="range"]
  ProgressDark: ["aria-progressbar-name", "aria-required-children", "label"],
  // color-contrast (all styles): p[data-slot="field-description"]
  RadioGroupLight: ["color-contrast"],
  // button-name (all styles): button[data-slot="select-trigger"]
  // select-name (all styles): select[data-slot="native-select"]
  // color-contrast (maia, luma, rhea): span[data-slot="select-value"], p[data-slot="item-description"]
  SelectLight: ["button-name", "select-name", "color-contrast"],
  // button-name (all styles): button[data-slot="select-trigger"]
  // select-name (all styles): select[data-slot="native-select"]
  SelectDark: ["button-name", "select-name"],
  // aria-command-name (all styles): span[data-slot="button"]
  // color-contrast (all styles): span[data-slot="avatar-fallback"]
  // list (all styles): ul[data-slot="sidebar-menu"]
  // listitem (all styles): li[data-slot="sidebar-menu-item"]
  // nested-interactive (all styles): button[data-slot="dropdown-menu-trigger"]
  SidebarIconLight: [
    "aria-command-name",
    "color-contrast",
    "list",
    "listitem",
    "nested-interactive",
  ],
  // aria-command-name (all styles): span[data-slot="button"]
  // list (all styles): ul[data-slot="sidebar-menu"]
  // listitem (all styles): li[data-slot="sidebar-menu-item"]
  // nested-interactive (all styles): button[data-slot="dropdown-menu-trigger"]
  SidebarIconDark: [
    "aria-command-name",
    "list",
    "listitem",
    "nested-interactive",
  ],
  // label (all styles): input[type="range"]
  SliderLight: ["label"],
  // label (all styles): input[type="range"]
  SliderDark: ["label"],
  // color-contrast (vega, nova, maia, lyra, mira, luma, rhea): span[data-slot="badge"]
  SpinnerLight: ["color-contrast"],
  // button-name (all styles): button[data-slot="select-trigger"]
  // label (all styles): input[data-slot="input"]
  // scrollable-region-focusable (vega, nova, maia, luma, sera, rhea): div[data-slot="table-container"]
  TableLight: ["button-name", "label", "scrollable-region-focusable"],
  // button-name (all styles): button[data-slot="select-trigger"]
  // label (all styles): input[data-slot="input"]
  // scrollable-region-focusable (vega, nova, maia, luma, sera, rhea): div[data-slot="table-container"]
  TableDark: ["button-name", "label", "scrollable-region-focusable"],
  // button-name (all styles): button[data-slot="tabs-trigger"]
  TabsLight: ["button-name"],
  // button-name (all styles): button[data-slot="tabs-trigger"]
  TabsDark: ["button-name"],
  // button-name (all styles): button[data-slot="button"]
  ToggleLight: ["button-name"],
  // button-name (all styles): button[data-slot="button"]
  ToggleDark: ["button-name"],
  // button-name (all styles): button[data-slot="select-trigger"]
  // color-contrast (all styles): .text-xs.text-muted-foreground, .px-1, .rounded-md, .text-muted-foreground
  // label-content-name-mismatch (all styles): button[data-slot="toggle-group-item"]
  ToggleGroupLight: [
    "button-name",
    "color-contrast",
    "label-content-name-mismatch",
  ],
  // button-name (all styles): button[data-slot="select-trigger"]
  // label-content-name-mismatch (all styles): button[data-slot="toggle-group-item"]
  ToggleGroupDark: ["button-name", "label-content-name-mismatch"],
  // button-name (all styles): button[data-slot="tooltip-trigger"]
  TooltipLight: ["button-name"],
  // button-name (all styles): button[data-slot="tooltip-trigger"]
  TooltipDark: ["button-name"],
  // color-contrast (maia): .truncate.text-xs.text-muted-foreground
  DropdownMenuLight: ["color-contrast"],
  // color-contrast (maia): button[data-slot="button"], button[data-slot="drawer-trigger"]
  MarkerLight: ["color-contrast"],
}
