// Story name -> axe rules turned off for that story in upstream.stories.tsx.
// Only for failures in upstream's own components or examples, which we do not
// patch (D5): each comment names the rule, the style(s) where it fails and the
// failing selector(s). The Example scaffold's title is excluded from axe for
// every story in .storybook/preview.tsx, so it never appears here.
// An exception applies only in the styles it lists.
import { STYLES, type StyleName } from "../../scripts/styles.ts"

type A11yException = { rule: string; styles: readonly StyleName[] }

const ALL_STYLES = STYLES

export const a11yExceptions: Record<string, readonly A11yException[]> = {
  // color-contrast (all styles): button[data-slot="alert-dialog-trigger"]
  AlertDialogLight: [{ rule: "color-contrast", styles: ALL_STYLES }],
  // color-contrast (all styles): div[data-slot="alert-description"], p, a[href="#"], li:nth-child(1), li:nth-child(2), li:nth-child(3)
  AlertLight: [{ rule: "color-contrast", styles: ALL_STYLES }],
  // color-contrast (all styles): span[data-slot="attachment-description"]
  AttachmentLight: [{ rule: "color-contrast", styles: ALL_STYLES }],
  // color-contrast (all styles): span[data-slot="attachment-description"]
  AttachmentDark: [{ rule: "color-contrast", styles: ALL_STYLES }],
  // color-contrast (all styles): span[data-slot="avatar-fallback"], div[data-slot="avatar-group-count"]
  AvatarLight: [{ rule: "color-contrast", styles: ALL_STYLES }],
  // color-contrast (all styles): span[data-slot="badge"], a[data-slot="badge"]
  BadgeLight: [{ rule: "color-contrast", styles: ALL_STYLES }],
  // color-contrast (all styles): span[data-slot="badge"]
  BadgeDark: [{ rule: "color-contrast", styles: ALL_STYLES }],
  // color-contrast (all styles): div[data-slot="bubble-content"], button[data-slot="collapsible-trigger"]
  BubbleLight: [{ rule: "color-contrast", styles: ALL_STYLES }],
  // button-name (all styles): button[data-slot="button"]
  // color-contrast (all styles): button[data-slot="button"]
  ButtonLight: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "color-contrast", styles: ALL_STYLES },
  ],
  // button-name (all styles): button[data-slot="button"]
  ButtonDark: [{ rule: "button-name", styles: ALL_STYLES }],
  // button-name (all styles): button[data-slot="dropdown-menu-trigger"], button[data-slot="select-trigger"], button[data-slot="button"]
  // label (all styles): input[data-slot="input"]
  // color-contrast (maia, luma, rhea): div[data-slot="input-group-addon"]
  ButtonGroupLight: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
    { rule: "color-contrast", styles: ["maia", "luma", "rhea"] },
  ],
  // button-name (all styles): button[data-slot="dropdown-menu-trigger"], button[data-slot="select-trigger"], button[data-slot="button"]
  // label (all styles): input[data-slot="input"]
  ButtonGroupDark: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
  ],
  // label-content-name-mismatch (all styles): button[data-slot="button"]
  // landmark-unique (all styles): nav[aria-label="Navigation bar"]
  // scope-attr-valid (all styles): td[role="rowheader"]
  CalendarLight: [
    { rule: "label-content-name-mismatch", styles: ALL_STYLES },
    { rule: "landmark-unique", styles: ALL_STYLES },
    { rule: "scope-attr-valid", styles: ALL_STYLES },
  ],
  // label-content-name-mismatch (all styles): button[data-slot="button"]
  // landmark-unique (all styles): nav[aria-label="Navigation bar"]
  // scope-attr-valid (all styles): td[role="rowheader"]
  CalendarDark: [
    { rule: "label-content-name-mismatch", styles: ALL_STYLES },
    { rule: "landmark-unique", styles: ALL_STYLES },
    { rule: "scope-attr-valid", styles: ALL_STYLES },
  ],
  // color-contrast (all styles): span[data-slot="avatar-fallback"], div[data-slot="avatar-group-count"]
  // scrollable-region-focusable (all styles): .max-h-48
  CardLight: [
    { rule: "color-contrast", styles: ALL_STYLES },
    { rule: "scrollable-region-focusable", styles: ALL_STYLES },
  ],
  // scrollable-region-focusable (all styles): .max-h-48
  CardDark: [{ rule: "scrollable-region-focusable", styles: ALL_STYLES }],
  // landmark-unique (all styles): div[data-slot="carousel"]
  CarouselLight: [{ rule: "landmark-unique", styles: ALL_STYLES }],
  // landmark-unique (all styles): div[data-slot="carousel"]
  CarouselDark: [{ rule: "landmark-unique", styles: ALL_STYLES }],
  // aria-toggle-field-name (all styles): span[data-slot="checkbox"]
  // color-contrast (all styles): p[data-slot="field-description"]
  // empty-table-header (all styles): th[data-slot="table-head"]
  CheckboxLight: [
    { rule: "aria-toggle-field-name", styles: ALL_STYLES },
    { rule: "color-contrast", styles: ALL_STYLES },
    { rule: "empty-table-header", styles: ALL_STYLES },
  ],
  // aria-toggle-field-name (all styles): span[data-slot="checkbox"]
  // empty-table-header (all styles): th[data-slot="table-head"]
  CheckboxDark: [
    { rule: "aria-toggle-field-name", styles: ALL_STYLES },
    { rule: "empty-table-header", styles: ALL_STYLES },
  ],
  // button-name (all styles): button[data-slot="collapsible-trigger"]
  CollapsibleLight: [{ rule: "button-name", styles: ALL_STYLES }],
  // button-name (all styles): button[data-slot="collapsible-trigger"]
  CollapsibleDark: [{ rule: "button-name", styles: ALL_STYLES }],
  // button-name (all styles): button[data-slot="input-group-button"], button[data-slot="combobox-clear"], button[data-slot="combobox-trigger"], button[data-slot="combobox-chip-remove"], button[data-slot="select-trigger"]
  // label (all styles): input[data-slot="combobox-chip-input"]
  // color-contrast (maia, luma, rhea): span[data-slot="select-value"], button[data-slot="button"]
  ComboboxLight: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
    { rule: "color-contrast", styles: ["maia", "luma", "rhea"] },
  ],
  // button-name (all styles): button[data-slot="input-group-button"], button[data-slot="combobox-clear"], button[data-slot="combobox-trigger"], button[data-slot="combobox-chip-remove"], button[data-slot="select-trigger"]
  // label (all styles): input[data-slot="combobox-chip-input"]
  ComboboxDark: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
  ],
  // aria-required-children (all styles): div[data-slot="command-list"]
  CommandLight: [{ rule: "aria-required-children", styles: ALL_STYLES }],
  // aria-required-children (all styles): div[data-slot="command-list"]
  CommandDark: [{ rule: "aria-required-children", styles: ALL_STYLES }],
  // color-contrast (all styles): div[data-slot="empty-description"], a[data-slot="button"]
  EmptyLight: [{ rule: "color-contrast", styles: ALL_STYLES }],
  // color-contrast (all styles): label[data-slot="field-label"], span[data-slot="select-value"], select[data-slot="native-select"]
  // label (all styles): input[type="range"]
  FieldLight: [
    { rule: "color-contrast", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
  ],
  // label (all styles): input[type="range"]
  FieldDark: [{ rule: "label", styles: ALL_STYLES }],
  // button-name (all styles): button[data-slot="select-trigger"]
  // select-name (all styles): select[data-slot="native-select"]
  InputLight: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "select-name", styles: ALL_STYLES },
  ],
  // button-name (all styles): button[data-slot="select-trigger"]
  // select-name (all styles): select[data-slot="native-select"]
  InputDark: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "select-name", styles: ALL_STYLES },
  ],
  // aria-command-name (all styles): div[data-slot="popover-trigger"]
  // button-name (all styles): button[data-slot="button"], button[data-slot="tooltip-trigger"]
  // color-contrast (all styles): kbd[data-slot="kbd"], div[data-slot="input-group-addon"], span, label[data-slot="field-label"], button[data-slot="button"], button[data-slot="dropdown-menu-trigger"], .font-mono
  // label (all styles): input[data-slot="input-group-control"]
  // nested-interactive (all styles): div[data-slot="popover-trigger"]
  InputGroupLight: [
    { rule: "aria-command-name", styles: ALL_STYLES },
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "color-contrast", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
    { rule: "nested-interactive", styles: ALL_STYLES },
  ],
  // aria-command-name (all styles): div[data-slot="popover-trigger"]
  // button-name (all styles): button[data-slot="button"], button[data-slot="tooltip-trigger"]
  // color-contrast (all styles): p[data-slot="field-description"], div[data-slot="input-group-addon"]
  // label (all styles): input[data-slot="input-group-control"]
  // nested-interactive (all styles): div[data-slot="popover-trigger"]
  InputGroupDark: [
    { rule: "aria-command-name", styles: ALL_STYLES },
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "color-contrast", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
    { rule: "nested-interactive", styles: ALL_STYLES },
  ],
  // button-name (all styles): button[data-slot="tooltip-trigger"]
  // color-contrast (all styles): kbd[data-slot="kbd"], samp
  // label (all styles): input[data-slot="input-group-control"]
  KbdLight: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "color-contrast", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
  ],
  // button-name (all styles): button[data-slot="tooltip-trigger"]
  // label (all styles): input[data-slot="input-group-control"]
  KbdDark: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
  ],
  // select-name (all styles): select[data-slot="native-select"]
  NativeSelectLight: [{ rule: "select-name", styles: ALL_STYLES }],
  // select-name (all styles): select[data-slot="native-select"]
  NativeSelectDark: [{ rule: "select-name", styles: ALL_STYLES }],
  // landmark-unique (all styles): nav[data-slot="pagination"]
  PaginationLight: [{ rule: "landmark-unique", styles: ALL_STYLES }],
  // landmark-unique (all styles): nav[data-slot="pagination"]
  PaginationDark: [{ rule: "landmark-unique", styles: ALL_STYLES }],
  // aria-progressbar-name (all styles): div[data-slot="progress"]
  // aria-required-children (all styles): div[data-slot="item-group"]
  // label (all styles): input[type="range"]
  ProgressLight: [
    { rule: "aria-progressbar-name", styles: ALL_STYLES },
    { rule: "aria-required-children", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
  ],
  // aria-progressbar-name (all styles): div[data-slot="progress"]
  // aria-required-children (all styles): div[data-slot="item-group"]
  // label (all styles): input[type="range"]
  ProgressDark: [
    { rule: "aria-progressbar-name", styles: ALL_STYLES },
    { rule: "aria-required-children", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
  ],
  // color-contrast (all styles): p[data-slot="field-description"]
  RadioGroupLight: [{ rule: "color-contrast", styles: ALL_STYLES }],
  // button-name (all styles): button[data-slot="select-trigger"]
  // select-name (all styles): select[data-slot="native-select"]
  // color-contrast (maia, luma, rhea): span[data-slot="select-value"], p[data-slot="item-description"]
  SelectLight: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "select-name", styles: ALL_STYLES },
    { rule: "color-contrast", styles: ["maia", "luma", "rhea"] },
  ],
  // button-name (all styles): button[data-slot="select-trigger"]
  // select-name (all styles): select[data-slot="native-select"]
  SelectDark: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "select-name", styles: ALL_STYLES },
  ],
  // aria-command-name (all styles): span[data-slot="button"]
  // color-contrast (all styles): span[data-slot="avatar-fallback"]
  // list (all styles): ul[data-slot="sidebar-menu"]
  // listitem (all styles): li[data-slot="sidebar-menu-item"]
  // nested-interactive (all styles): button[data-slot="dropdown-menu-trigger"]
  SidebarIconLight: [
    { rule: "aria-command-name", styles: ALL_STYLES },
    { rule: "color-contrast", styles: ALL_STYLES },
    { rule: "list", styles: ALL_STYLES },
    { rule: "listitem", styles: ALL_STYLES },
    { rule: "nested-interactive", styles: ALL_STYLES },
  ],
  // aria-command-name (all styles): span[data-slot="button"]
  // list (all styles): ul[data-slot="sidebar-menu"]
  // listitem (all styles): li[data-slot="sidebar-menu-item"]
  // nested-interactive (all styles): button[data-slot="dropdown-menu-trigger"]
  SidebarIconDark: [
    { rule: "aria-command-name", styles: ALL_STYLES },
    { rule: "list", styles: ALL_STYLES },
    { rule: "listitem", styles: ALL_STYLES },
    { rule: "nested-interactive", styles: ALL_STYLES },
  ],
  // label (all styles): input[type="range"]
  SliderLight: [{ rule: "label", styles: ALL_STYLES }],
  // label (all styles): input[type="range"]
  SliderDark: [{ rule: "label", styles: ALL_STYLES }],
  // color-contrast (vega, nova, maia, lyra, mira, luma, rhea): span[data-slot="badge"]
  SpinnerLight: [
    {
      rule: "color-contrast",
      styles: ["vega", "nova", "maia", "lyra", "mira", "luma", "rhea"],
    },
  ],
  // button-name (all styles): button[data-slot="select-trigger"]
  // label (all styles): input[data-slot="input"]
  // scrollable-region-focusable (vega, nova, maia, luma, sera, rhea): div[data-slot="table-container"]
  TableLight: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
    {
      rule: "scrollable-region-focusable",
      styles: ["vega", "nova", "maia", "luma", "sera", "rhea"],
    },
  ],
  // button-name (all styles): button[data-slot="select-trigger"]
  // label (all styles): input[data-slot="input"]
  // scrollable-region-focusable (vega, nova, maia, luma, sera, rhea): div[data-slot="table-container"]
  TableDark: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "label", styles: ALL_STYLES },
    {
      rule: "scrollable-region-focusable",
      styles: ["vega", "nova", "maia", "luma", "sera", "rhea"],
    },
  ],
  // button-name (all styles): button[data-slot="tabs-trigger"]
  TabsLight: [{ rule: "button-name", styles: ALL_STYLES }],
  // button-name (all styles): button[data-slot="tabs-trigger"]
  TabsDark: [{ rule: "button-name", styles: ALL_STYLES }],
  // button-name (all styles): button[data-slot="button"]
  ToggleLight: [{ rule: "button-name", styles: ALL_STYLES }],
  // button-name (all styles): button[data-slot="button"]
  ToggleDark: [{ rule: "button-name", styles: ALL_STYLES }],
  // button-name (all styles): button[data-slot="select-trigger"]
  // color-contrast (all styles): .text-xs.text-muted-foreground, .px-1, .rounded-md, .text-muted-foreground
  // label-content-name-mismatch (all styles): button[data-slot="toggle-group-item"]
  ToggleGroupLight: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "color-contrast", styles: ALL_STYLES },
    { rule: "label-content-name-mismatch", styles: ALL_STYLES },
  ],
  // button-name (all styles): button[data-slot="select-trigger"]
  // label-content-name-mismatch (all styles): button[data-slot="toggle-group-item"]
  ToggleGroupDark: [
    { rule: "button-name", styles: ALL_STYLES },
    { rule: "label-content-name-mismatch", styles: ALL_STYLES },
  ],
  // button-name (all styles): button[data-slot="tooltip-trigger"]
  TooltipLight: [{ rule: "button-name", styles: ALL_STYLES }],
  // button-name (all styles): button[data-slot="tooltip-trigger"]
  TooltipDark: [{ rule: "button-name", styles: ALL_STYLES }],
  // color-contrast (maia): .truncate.text-xs.text-muted-foreground
  // color-contrast (all styles, timing-dependent): span[data-slot="avatar-fallback"]
  // shows while the remote https://github.com/*.png avatar has not loaded,
  // seen in luma, rhea and mira on different runs
  DropdownMenuLight: [{ rule: "color-contrast", styles: ALL_STYLES }],
  // color-contrast (maia): button[data-slot="button"], button[data-slot="drawer-trigger"]
  MarkerLight: [{ rule: "color-contrast", styles: ["maia"] }],
}
