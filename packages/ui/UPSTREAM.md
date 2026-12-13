# Upstream

## Pinned commit

`packages/ui/upstream/` is a pristine copy of shadcn's Base UI sources from
`shadcn-ui/ui` at commit `c666d3cf934de461faf5ebfb24717cf06ab3bbd5`
(path `apps/v4/registry`, MIT). The commit is `UPSTREAM_COMMIT` in
`scripts/upstream.ts`; `upstream/UPSTREAM.json` records what was fetched.
The CLI is pinned to `shadcn@4.24.1`. Never edit `upstream/` by hand, and it
is excluded from lint, format and typecheck.

## Updating

`src/` holds upstream's files with their imports rewritten
(`rewriteUpstreamImports`) and formatted with the repo's oxfmt config, plus
our own files and the patches below. `scripts/vendor-upstream.ts --write-src`
writes that generated form. **Run straight into `src/`, it replaces every file
that has an upstream counterpart, so it silently drops the patches and every
other hand edit.** Instead, write two trees, one per pin, and merge the
difference into `src/`.

Run steps 1 to 6 from `packages/ui`, so oxfmt finds the repo's config. `$B`
and `$N` are two absolute paths outside the repo that do not exist yet (the
script adds files but never deletes any), for example
`B=/tmp/athene-upstream/base N=/tmp/athene-upstream/new`.

1. Write the base tree from the current pin, before changing anything:

   ```sh
   node scripts/vendor-upstream.ts --write-src=$B
   diff -rq $B src | grep -v '^Only in src'
   ```

   The diff must list only the files under Patches. ("Only in src" files are
   ours alone: `lib/utils.ts`, `internal/icon-placeholder.tsx`,
   `examples/a11y-exceptions.ts`, `styles/`, `components/<name>-client.tsx`,
   ...) Any other file is a hand edit
   that is not recorded: record it under Patches or undo it first.

2. Change `UPSTREAM_COMMIT` in `scripts/upstream.ts`, then vendor the new
   pin into `upstream/` (set `GITHUB_TOKEN` to avoid the unauthenticated API
   rate limit):

   ```sh
   pnpm upstream:vendor
   ```

3. Review what upstream changed (`git diff upstream/`) and update the lists
   that follow it:
   - `EXCLUDED_EXAMPLES` in `scripts/upstream.ts`: add a new example that
     imports a package outside our set or is not one component's example;
     remove one whose component we now ship.
   - `STYLES` in `scripts/styles.ts`: one entry per
     `upstream/styles/style-*.css` (`style.test.ts` fails until they match).
     The Vitest projects, the build and the compare all follow this list.
   - `package.json` dependencies: every package the components import, at the
     version upstream's `_registry.ts` items ask for (for example
     `recharts@3.8.0`), then `pnpm install`. The built items carry upstream's
     `dependencies` as they are; `package.json` is what Storybook, the tests
     and the typecheck use.
   - `shadcn` stays pinned to one exact version. If the new styles need a
     newer CLI, update it on purpose and check `CLI_NAMES` in
     `scripts/style.ts` against the set in `shadcn/utils`.

4. Write the new tree, the same way as the base:

   ```sh
   node scripts/vendor-upstream.ts --write-src=$N
   ```

5. Merge each file into `src/` with `git merge-file` (base `$B`, ours `src/`,
   theirs `$N`). A file new upstream is copied. `examples/upstream.stories.tsx`
   is generated, so it is copied, not merged. A file upstream removed is
   reported: delete it from `src/` along with anything that uses it.

   ```sh
   (cd $N && find . -type f) | while read -r f; do
     if [ "$f" = ./examples/upstream.stories.tsx ] || [ ! -e "$B/$f" ]; then
       cp "$N/$f" "src/$f"
     else
       git merge-file "src/$f" "$B/$f" "$N/$f" || echo "conflict: src/$f"
     fi
   done
   (cd $B && find . -type f) | while read -r f; do
     [ -e "$N/$f" ] || echo "removed upstream: src/$f"
   done
   ```

   Resolve every conflict by hand, then update Patches below: drop a patch
   upstream made unnecessary, add one for each new change with its reason.

6. Re-derive the axe exceptions. `src/examples/a11y-exceptions.ts` turns off
   rules per story and per style, only for failures in upstream's own
   components and examples. Empty the `a11yExceptions` object, run every
   story test (`pnpm exec vitest run`), and add back one entry per failing
   story with the styles where it fails and a comment naming the rule, the
   styles and the failing selectors.

7. Verify, from the repo root (`cd ../..`):

   ```sh
   pnpm format
   pnpm check
   REGISTRY_URL=https://athene-x.github.io/ui/r pnpm --filter @athene-x/ui registry:build
   pnpm --filter @athene-x/ui registry:test
   pnpm --filter @athene-x/ui upstream:compare [style...]
   ```

   The build fails on a `cn-*` name it did not resolve. Most come from a
   rule we have not written; the few that shadcn's own published JSON also
   keeps (they sit outside `className` and `cva`) belong in `LEFTOVER_NAMES`
   in `scripts/build-registry.ts`, each checked against that JSON.

   `upstream:compare` (needs network) compares every built item with what
   shadcn publishes for the same style and exits 1 on a difference in an item
   that has no file under Patches. A difference in an item with no file under
   Patches is a bug in the build or in the normalization in
   `scripts/compare-upstream.ts`.

8. Update the pinned commit at the top of this file.

### What "equal" means

`upstream:compare` reports a file as equal when ours and shadcn's match after
the same normalization on both sides: the imports between items
(`@/registry/base-<style>/ui/x` in theirs, `@/components/athene-x/x` in ours)
are rewritten to one form, then the source is formatted with the repo's oxfmt
config (`scripts/format.ts`), which also sorts the imports and the Tailwind
classes. So equal means the same code and the same classes, in the same
order once sorted; the published JSON on each side can still differ in class
order and line breaks. Dependencies and registry dependencies are compared as
sorted lists, leaving out `tokens`, which only we have. The build formats the
files it ships with the same config.

## Client parts

A file upstream ships without `"use client"` stays without it, so what it
exports stays callable from a server component (for example
`buttonVariants()` in a server page). When our additions need hooks, effects
or refs, that code goes in `src/components/<name>-client.tsx`, which starts
with `"use client"` and is its own registry item `<name>-client`
(`registry:ui`, in `registry.json`). `<name>.tsx` imports it as
`@athene-x/ui/components/<name>-client`, so the build adds the registry
dependency; the client part never imports `<name>.tsx`. These files are ours
alone: upstream has no counterpart, so they are not listed under Patches, and
a merge never touches them. `scripts/patches.test.ts` counts a client part as
part of its `<name>.tsx`, which must be under Patches. It fails when a
patched component's directive differs from upstream's, when a patched
component without the directive calls a hook upstream's file does not, and
when a client part does not start with `"use client"`.

## Patches

Files in `src/` that differ from upstream, with the reason. `scripts/patches.test.ts`
checks this list: it must match the files that really differ from upstream
exactly, and an upstream example is never patched because of our API (only
for the typecheck reasons below). If an example breaks, the component
stopped behaving like upstream.

- `src/components/alert-dialog.tsx`: adds `spacing` (`default`, `sm`) on `AlertDialogContent`, `variant` (`default`, `destructive`) on `AlertDialogMedia`, and an `onClick` on `AlertDialogAction` that may return a promise (its event is Button's, so `event.preventBaseUIHandler()` works as on upstream's). `spacing` sets `data-spacing` and, for `sm`, the one name `cn-alert-dialog-content-spacing-sm` (padding one step under upstream's, which in `nova` also moves the footer's negative margins and padding); `variant="destructive"` adds `cn-alert-dialog-media-variant-destructive` and no `data-variant`. A promise keeps the dialog open with the action loading until it settles: it closes on resolve, stays open on a rejection (the error is not consumed: it surfaces as an unhandled rejection, as from an async `onClick` on upstream's button) or `event.preventDefault()`, and Escape and Cancel are blocked meanwhile. The parts outside `<AlertDialog>` act as upstream's. Our `cn-*` names go through `cva`, because the style transform only resolves a name that is a plain string. a11y exceptions that act without a prop of ours: Cancel gets focus first (not on a touch open, where the popup takes focus as upstream's does; with no Cancel the focus is upstream's; an `initialFocus` of the caller's wins) and `AlertDialogMedia` has `aria-hidden="true"`. Upstream's `"use client"` and its props otherwise render upstream's DOM, apart from the new `data-spacing`.
- `src/components/badge.tsx`: adds the `brand`, `success` and `warning` variants and the `appearance` (`soft`, `solid`, `outline`) and `size` (`sm`) props. `badgeVariants` makes all the class choices: the three colours (and `destructive` when given an `appearance`) use `cn-badge-color-*` with `cn-badge-appearance-*` (`soft` unless given), `size="sm"` adds `cn-badge-size-sm`, and every other case keeps upstream's classes; cva's `class` and `className` keys pass through as in upstream's. `appearance` is ignored with a `warnOnce` warning on the variants it does not apply to. The element gets `data-appearance` when one takes effect, and no `data-size`. Still no `"use client"` and no hooks of ours, so `badgeVariants` and `Badge` stay usable in a server component. Upstream's props render upstream's DOM.
- `src/components/button.tsx`: adds the `brand`, `success` and `warning` variants and the `startIcon`/`endIcon`, `loading`/`loadingLabel` props, and renders `ButtonClient` from `button-client.tsx` instead of Base UI's `Button`, passing the class from `buttonVariants` and the size. Still no `"use client"`, so `buttonVariants` stays callable from a server component. `button-client.tsx` holds the icons, loading, the unnamed icon button warning and the a11y fixes (link semantics for a `render` element with an `href`, `nativeButton` inferred for another tag), and renders Base UI's `Button`. The loading live region is added empty and filled one render later when `loading` is first passed after mount, and the button element is kept when it appears. Upstream's props render upstream's DOM.
- `src/components/button-group.tsx`: adds `render` on `ButtonGroup`, which replaces the `<div>` through `renderElement` from `lib/render` (no hook, so the file keeps upstream's lack of `"use client"`): the element's own props win and class names merge, and `role`, `data-slot` and `data-orientation` are kept. `ButtonGroupText` keeps upstream's `useRender`. `ButtonGroupSeparator` gets `decorative` from `Separator` with no change here. Upstream's props render upstream's DOM.
- `src/components/calendar.tsx`: adds `size` (`default`, `lg`), `previousMonthLabel` and `nextMonthLabel`, and `export type { DateRange }` (react-day-picker's type, for the date picker). `lg` adds the one name `cn-calendar-size-lg` through `cva` (the style transform only resolves a name that is a plain string), after upstream's classes and before the caller's `className`, so tailwind-merge lets it win over `cn-calendar`'s `--cell-size` and lose to the caller's; its rule in each style is `--cell-size` two spacing steps above `cn-calendar`'s (`scripts/style.test.ts` cannot read a custom property, so `CalendarSizeInEveryStyle` asserts the 8px difference in every style). The two label props become `labels.labelPrevious` and `labels.labelNext`, and a `labels` the caller passes wins over them; with neither, `labels` is the caller's alone. No attribute is added. Still has `"use client"` as upstream does; no new hook. a11y fix: `CalendarDayButton` passes its `ref` to the `Button` (upstream creates it and focuses it in an effect but never attaches it), so an arrow key moves the DOM focus with the day instead of leaving it on the old day; no DOM or look change. Upstream's props render upstream's DOM.
- `src/components/checkbox.tsx`: adds `size` (`default`, `lg`). `lg` adds the one name `cn-checkbox-size-lg` through `cva` (the style transform only resolves a name that is a plain string), after upstream's classes and before the caller's `className`, so tailwind-merge lets it win over `cn-checkbox`'s size and lose to the caller's. Its rule in each style is `cn-checkbox`'s size plus 1 and, through the indicator's `data-slot`, the icon at `cn-checkbox-indicator`'s `size-3.5` plus 0.5; `scripts/style.test.ts` checks the box. No attribute is added (no `data-size`). a11y exception that acts without a prop of ours: the indicator gets a `render` function that shows the minus icon of upstream's `InputOTPSeparator` (the same five icon names) instead of the check while the state is indeterminate, so what is seen matches `aria-checked="mixed"`; it reads Base UI's state, so a `parent` checkbox of a `CheckboxGroup` is covered. Otherwise the indicator renders upstream's span and check. Upstream's `"use client"` is kept.
- `src/components/combobox.tsx`: adds `controlSize` (`default`, `lg`), `inputClassName`, `openLabel` and `clearLabel` on `ComboboxInput`, `openLabel` on `ComboboxTrigger`, `clearLabel` on `ComboboxClear` (upstream's internal clear button, now exported), the new part `ComboboxStatus` (`loading`, `loadingLabel`; `data-slot="combobox-status"`, `cn-combobox-status`), `collisionPadding`, `positionMethod`, `container` and `keepMounted` on `ComboboxContent`, `listLabel` on `ComboboxList`, `emptyLabel` on `ComboboxEmpty`, `size` (`default`, `lg`) on `ComboboxChips` and `removeLabel` on `ComboboxChip`. `controlSize` is passed as `InputGroup`'s `size`; the prop is not called `size` because upstream's `size` is the HTML attribute, which still reaches the `<input>`. `inputClassName` is the `<input>`'s `className`. Each label is the `aria-label` of its element when passed (an `aria-label` of the caller's wins), and nothing is set otherwise; `emptyLabel` is the text when there are no children. The trigger and clear buttons inside `ComboboxInput` keep upstream's order and conditions. `ComboboxContent`'s new props pass on to Base UI's `Portal` and `Positioner` with Base UI's defaults; upstream's `sideOffset`, `align` and `alignOffset` are unchanged. `size="lg"` adds the one name `cn-combobox-chips-size-lg` through `cva` (the style transform only resolves a name that is a plain string), after upstream's classes and before the caller's `className`, so tailwind-merge lets it win over `cn-combobox-chips`' minimum height and lose to the caller's; its rule in each style is a `min-h-*` as high as `cn-button-size-lg`, and `scripts/style.test.ts` checks it. `cn-combobox-status` is the style's `cn-combobox-empty` without its hiding (`flex`, as Base UI's status must stay displayed) and with its vertical padding only while it has content. No `data-size` is added. Upstream's `"use client"` is kept; upstream's props render upstream's DOM.
- `src/components/context-menu.tsx`: adds `spacing` (`default`, `sm`), `container` and `collisionPadding` on `ContextMenuContent`, which `ContextMenuSubContent` passes through. `spacing="sm"` adds the one name `cn-context-menu-content-spacing-sm` through `cva`, after upstream's classes and before the caller's `className`: it reaches the item, checkbox item, radio item and sub-trigger rows by their `data-slot` and lowers their vertical padding (and `min-h-7`) by one step, and the content sets `data-spacing` only when the prop is passed. `container` and `collisionPadding` pass to `Portal` and `Positioner` with no default of ours. Upstream's `"use client"` is kept and there is no hook. Upstream's props render upstream's DOM.
- `src/components/dialog.tsx`: adds `width` (`default`, `lg`, `xl`), `spacing` (`default`, `sm`) and `closeLabel` on `DialogContent`, `closeLabel` on `DialogFooter`, and the new part `DialogBody`. `width` adds `sm:max-w-2xl` or `sm:max-w-4xl` after upstream's classes and before the caller's `className`, so it wins over the style's `sm:max-w-*` and loses to the caller's; `spacing="sm"` adds the one name `cn-dialog-content-spacing-sm` (padding one step under upstream's, which in `nova` also moves the footer's negative margins and padding, in `sera` moves the X button in to the new padding, and in every style sets the body's padding); both go through `cva`, because the style transform only resolves a name that is a plain string. The content always sets `data-width` and `data-spacing`, and the built-in X sets `data-corner-close`, so the body's edges and `sera`'s X rule apply to it and not to a `DialogClose` of the caller's (which has the same `data-slot`). `closeLabel` (default `"Close"`) replaces the text upstream writes in the X button's `sr-only` span and in the footer's close button. `DialogBody` (`cn-dialog-body`, which sets `--dialog-body-padding` to the content's padding and the focus ring to the style's button ring) scrolls, sets `data-overflow-top`/`data-overflow-bottom` and a `tabIndex` while it overflows, and at the top or bottom edge of the content reaches the edge and pads itself, looking through one wrapper; its edge selectors take a `DialogContent` or a `SheetContent` (`:is([data-slot=dialog-content],[data-slot=sheet-content])`), so `SheetBody` reuses them, and its negative margins read `--dialog-body-bleed`, falling back to `--dialog-body-padding`, so a dialog renders as before and `SheetBody` sets it to `0px`. Only when the content holds a `DialogBody` (`has-data-[slot=dialog-body]:`) is it capped at the screen height and laid out as a flex column instead of upstream's grid, whose rows would grow past the cap; without a body the content renders as upstream's. A popup ref warns once in development when the dialog opens without a name. Upstream's `"use client"`, props and exports are kept.
- `src/components/dropdown-menu.tsx`: adds `spacing` (`default`, `sm`), `container` and `collisionPadding` on `DropdownMenuContent`, which `DropdownMenuSubContent` passes through. `spacing="sm"` adds the one name `cn-dropdown-menu-content-spacing-sm` through `cva`, after upstream's classes and before the caller's `className`: it reaches the item, checkbox item, radio item and sub-trigger rows by their `data-slot` and lowers their vertical padding (and `min-h-7`) by one step, and the content sets `data-spacing` only when the prop is passed. `container` and `collisionPadding` pass to `Portal` and `Positioner` with no default of ours. `DropdownMenu` and `DropdownMenuTrigger` take Base UI's generic `Payload` (the type of a handle's payload), which only changes types. Upstream's `"use client"` is kept and there is no hook. Upstream's props render upstream's DOM.
- `src/components/field.tsx`: adds Base UI's `Field.Root` props on `Field` (`name`, `validate`, `validationMode`, `validationDebounceTime`, `invalid`, `disabled`, `touched`, `dirty`, `actionsRef`), `nativeLabel` (default `true`) on `FieldLabel`, `match` on `FieldError`, `render` on `FieldSet` and `FieldContent`, and the parts `FieldItem` (`data-slot="field-item"`, `cn-field-item`, a `<div>` that is the `render` of Base UI's `Field.Item` in a connected `Field` and plain elsewhere) and `FieldText` (`data-slot="field-text"`, `cn-field-text`, a `<p>`). Each upstream element is written once: without any `Field.Root` prop, `Field` returns upstream's `<div role="group">` as it is; with one, the same element is the `render` function of Base UI's `Field.Root`, which adds `data-invalid="true"` and `data-disabled="true"` from its state (Base UI writes `""`, which upstream's `data-[invalid=true]` and `group-data-[disabled=true]/field` rules do not read; a value the caller sets wins, and an undefined one leaves the state's value). Both names react to upstream's selectors, so `scripts/patches.test.ts` allows them for this file. A React context of ours (Base UI's parts throw outside their root) tells `FieldLabel`, `FieldDescription` and `FieldError` whether they are in a connected `Field`, and `FieldLegend` whether it is in a `FieldSet` given `render`: there the upstream element is the `render` of `Field.Label`, `Field.Description`, `Field.Error` or `Fieldset.Legend`, with the caller's `id` given to the Base UI part so that the links point at it, and elsewhere it is upstream's element. A connected `FieldError` shows while the field is invalid (its content is matched on the root's state, since Base UI's own test ignores the `invalid` prop) unless `match` says otherwise, and with no content it shows Base UI's validity message; outside, it is upstream's. In a `FieldSet` whose `render` is not a `<fieldset>`, `FieldLegend` is a `<div>`. `FieldContent`'s `render` goes through `renderElement` from `lib/render` (the style transform does not resolve a `cn-*` name passed to `renderPart` as a plain argument). The `cn-field-item` rule is each style's `cn-field` gap and `cn-field-text` its `cn-field-description` classes. Upstream's `"use client"` is kept, so the context and hooks need no client part. Upstream's props render upstream's DOM.
- `src/components/hover-card.tsx`: adds `spacing` (`default`, `sm`), `anchor`, `collisionPadding`, `container` and `keepMounted` on `HoverCardContent`. `spacing="sm"` adds the one name `cn-hover-card-content-spacing-sm` (padding one step under upstream's) through `cva`, after upstream's classes and before the caller's `className`, and the content sets `data-spacing` only when the prop is passed. The other four props pass to `Positioner` and `Portal` with no default of ours. Upstream's `"use client"` is kept and there is no hook. `HoverCard` and `HoverCardTrigger` take Base UI's generic `Payload` (the type of a handle's payload), which only changes types. Upstream's props render upstream's DOM.
- `src/components/input.tsx`: adds `controlSize` (`default`, `lg`). `lg` adds the one name `cn-input-control-size-lg` through `cva` (the style transform only resolves a name that is a plain string), after upstream's classes and before the caller's `className`, so tailwind-merge lets it win over `cn-input`'s height and padding and lose to the caller's. Its rule in each style is as high as `cn-button-size-lg` with `cn-input`'s horizontal padding plus 0.5 (`sera`'s `px-0` stays); `scripts/style.test.ts` checks the height. The prop is not called `size` because upstream's `size` is the HTML attribute, which still reaches the `<input>`. No attribute is added. Still no `"use client"` and no hook. Upstream's props render upstream's DOM.
- `src/components/input-group.tsx`: adds `size` (`default`, `lg`) and `render` on `InputGroup`, `render` and `htmlFor` on `InputGroupAddon`, and the sizes `default`, `lg`, `icon` and `icon-lg` on `InputGroupButton`. `size="lg"` adds the one name `cn-input-group-size-lg` through `cva` (the style transform only resolves a name that is a plain string), after upstream's classes and before the caller's `className`; its rule in each style is a bare `h-*` as high as `cn-button-size-lg` (`scripts/style.test.ts` checks it), which tailwind-merge lets win over `cn-input-group`'s `h-*` while upstream's `has-[…]:h-auto` (block add-ons, a textarea) stays and still wins, plus `[&>input]:h-*` so the input is as high as the group, as upstream's input is as high as `cn-input-group`. The group sets no `data-size`. `render` on both parts goes through `renderElement` from `lib/render` (the style transform does not resolve a `cn-*` name passed to `renderPart` as a plain argument): the element's own props win and class names merge. With `htmlFor`, `InputGroupAddon` is a native `<label for>` with upstream's `data-slot`, `data-align` and classes but without upstream's `role="group"` and click handler, so it focuses and names the control, a textarea included (upstream's handler only finds an `<input>`); without it the add-on is upstream's `<div>` with its handler. The four new button sizes are Button's own: `inputGroupButtonVariants` gives them no class and `size` is passed on to `Button` only for them, so upstream's four keep Button's default size under the `cn-input-group-button-size-*` rules; `data-size` keeps the value as upstream's does. `InputGroupText` gets no `data-slot`. Upstream's `"use client"` is kept and there is no hook of ours. Upstream's props render upstream's DOM.
- `src/components/input-otp.tsx`: adds `controlSize` (`default`, `lg`) and `codeLabel` on `InputOTP`, and a development warning. `lg` adds the one name `cn-input-otp-control-size-lg` to the container (`containerClassName`) through `cva` (the style transform only resolves a name that is a plain string), after upstream's classes and before the caller's `containerClassName`; its rule in each style sets the slots (`**:data-[slot=input-otp-slot]:size-N`) as high and wide as `cn-button-size-lg`, so a class on a slot does not win over it; `scripts/style.test.ts` checks the height. The prop is not called `size` because upstream's `size` is the HTML attribute, which still reaches the `<input>`. No `data-size` is added. `codeLabel` is the `aria-label` of the `<input>` when passed (an `aria-label` of the caller's wins), and nothing is set otherwise. `warnOnce` (in a `useEffect`) fires in development when an `id` has no `<label>` pointing at it and there is no `aria-label`, `aria-labelledby` or `codeLabel`. Upstream's `"use client"` is kept; upstream's props render upstream's DOM.
- `src/components/label.tsx`: adds `disabled` and `render`. `disabled` adds `cursor-not-allowed opacity-50` through `cva`, after upstream's classes and before the caller's `className` (upstream's `cn-label` dims a label beside a disabled peer with `opacity-50` in all 8 styles, so it is a plain class, not a `cn-*` name), and sets no attribute (no `data-disabled`). `render` replaces the `<label>` through `renderElement` from `lib/render` (no hook): the element's own props win and class names merge. Without either, `renderElement` creates upstream's `<label>` with the same props. Upstream's `"use client"` is kept.
- `src/components/menubar.tsx`: adds `size` (`default`, `lg`) on `Menubar`. `lg` adds the one name `cn-menubar-size-lg` through `cva`, after upstream's classes and before the caller's `className`: the bar is one step higher and the triggers, reached by their `data-slot`, grow with it; no attribute is set. `MenubarContent` and `MenubarSubContent` take `spacing`, `container` and `collisionPadding` from `DropdownMenuContent` unchanged, and `cn-dropdown-menu-content-spacing-sm` also reaches the `menubar-*` rows. `MenubarMenu` and `MenubarTrigger` take Base UI's generic `Payload`, which only changes types. Upstream's `"use client"` is kept and there is no hook. Upstream's props render upstream's DOM.
- `src/components/native-select.tsx`: adds `size` values `lg` and a number, `selectClassName` and `render`. `lg` adds the one name `cn-native-select-size-lg` through `cva` (the style transform only resolves a name that is a plain string), after upstream's classes and before the caller's `className`; its rule is a plain `h-*` as high as `cn-button-size-lg`, so tailwind-merge lets it win over `cn-native-select`'s height and lose to the caller's, and `scripts/style.test.ts` checks the height. `data-size` takes the new value `lg` on the attribute upstream already sets (a number gives `default`). A number above 1 is the `size` attribute of the `<select>` and adds `h-auto` and drops the arrow (the same in every style, so plain classes). `selectClassName` goes to the `<select>` (`className` stays on the wrapper). `render` replaces the `<select>` through `renderElement` from `lib/render` (no hook). Still no `"use client"`. Upstream's props render upstream's DOM.
- `src/components/popover.tsx`: adds `spacing` (`default`, `sm`), `showCloseButton` (default `false`), `closeLabel` (default `"Close"`), `anchor`, `collisionPadding`, `container` and `keepMounted` on `PopoverContent`, and the new part `PopoverClose` (`data-slot="popover-close"`, Base UI's `Close` as it is). `spacing="sm"` adds the one name `cn-popover-content-spacing-sm` (padding one step under upstream's) and the content sets `data-spacing` only when the prop is passed. `showCloseButton` adds `relative pe-12` (the same in every style, so plain classes) and, after the children, a Base UI `Close` rendered as a ghost `icon-sm` `Button` with `data-corner-close`, the icon of upstream's dialog X and the label in an `sr-only` span; its position is the new name `cn-popover-close`. The names and classes go through `cva`, after upstream's and before the caller's `className`. The other four props pass to `Positioner` and `Portal` with no default of ours. Upstream's `"use client"` is kept and there is no hook. `Popover` and `PopoverTrigger` take Base UI's generic `Payload` (the type of a handle's payload), which only changes types. Upstream's props render upstream's DOM.
- `src/components/radio-group.tsx`: adds `orientation` (`vertical`, `horizontal`) on `RadioGroup` and `size` (`default`, `lg`) on `RadioGroupItem`, both through `cva`, after upstream's classes and before the caller's `className`. `horizontal` adds `flex flex-wrap` (the same in every style, so plain classes; tailwind-merge lets `flex` win over `cn-radio-group`'s `grid`), and `vertical` keeps upstream's grid. `size="lg"` adds the one name `cn-radio-group-item-size-lg` (the style transform only resolves a name that is a plain string): `cn-radio-group-item`'s size plus 1 and, through the indicator's `data-slot`, the dot at `cn-radio-group-indicator-icon`'s `size-2` plus 0.5 (with a `dark:` twin at its `dark:size-2.5` plus 0.5 in `luma` and `rhea`); `scripts/style.test.ts` checks the circle. No attribute is added (no `data-orientation`, no `data-size`), and `orientation` does not reach the DOM. Upstream's `"use client"` is kept. Upstream's props render upstream's DOM.
- `src/components/select.tsx`: adds `SelectTrigger` `size` value `lg`, and `SelectContent` `emptyLabel`, `listLabel`, `collisionPadding` and `container`. `lg` adds the one name `cn-select-trigger-size-lg` through `cva` (the style transform only resolves a name that is a plain string), after upstream's classes and before the caller's `className`; its rule is a plain `h-*` as high as `cn-button-size-lg`, so tailwind-merge lets the caller's height win, and `scripts/style.test.ts` checks it. `data-size` takes the new value `lg` on the attribute upstream already sets. `emptyLabel`, when passed and there are no children, renders one `role="option"` `aria-disabled` element with `data-slot="select-empty"` and the new name `cn-select-empty` (not upstream's unused `cn-select-empty-aria`). `listLabel` is the list's `aria-label`; `collisionPadding` goes to the Positioner and `container` to the Portal, which leave them undefined as upstream does. No `data-slot` is added to the Positioner. Upstream's props render upstream's DOM.
- `src/components/separator.tsx`: adds `decorative` (default `false`). With `decorative`, Base UI's `Separator` gets `role`, `aria-orientation` set to `undefined` (so it renders neither) and `aria-hidden="true"`, spread after the caller's props so `decorative` wins over a `role` or `aria-hidden` of theirs; Base UI still sets `data-orientation`, so the classes and the line are unchanged. No new attribute name and no new class. Upstream's `"use client"` and its props render upstream's DOM.
- `src/components/sheet.tsx`: adds `spacing` (`default`, `sm`), `closeLabel` (default `"Close"`), `showOverlay` (default `true`), `container` and `keepMounted` on `SheetContent`, and the new part `SheetBody`. `spacing="sm"` adds the one name `cn-sheet-content-spacing-sm` through `cva` (the style transform only resolves a name that is a plain string), after upstream's classes and before the caller's `className`: it reaches the header, the footer and the body by their `data-slot`s, one step under upstream's header and footer padding, and the content sets `data-spacing` only when the prop is passed. `closeLabel` replaces the text upstream writes in the X button's `sr-only` span, and the built-in X sets `data-corner-close` so `SheetBody` keeps clear of it and not of a `SheetClose` of the caller's (same `data-slot`). `showOverlay={false}` leaves out the overlay; `container` and `keepMounted` pass to Base UI's `Portal` with no default of ours. `SheetBody` (`data-slot="sheet-body"`) is `DialogBody` with `cn-sheet-body` (the style's header padding as `--dialog-body-padding`, after `cn-dialog-body` on the same element), `wrap-anywhere` and `--dialog-body-bleed: 0px` (a sheet's content has no padding to reach across). Only when the content holds a `SheetBody` (`[:where(&:has([data-slot=sheet-body]))]:`, no added specificity, so the caller's `max-h-*` wins) is it capped at `max-h-full`, so a top or bottom sheet stays on the screen and the body scrolls; without a body the content renders as upstream's. Upstream's `"use client"`, props and exports are kept, plus the export `SheetBody`.
- `src/components/slider.tsx`: adds `size` (`default`, `lg`), `valueLabel`, `minimumLabel`, `maximumLabel`, `getAriaLabel` and `getAriaValueText`. `lg` adds the one name `cn-slider-size-lg` on the Control through `cva` (the style transform only resolves a name that is a plain string), after upstream's classes; its rule sets the thumb two spacing steps and the track half a step above upstream's, by selector, and `scripts/style.test.ts` checks both heights. The labels become the `aria-label` of a thumb (one thumb: `valueLabel`; two: `minimumLabel`, `maximumLabel`; more: `<valueLabel> N`) and have no default; `getAriaLabel` and `getAriaValueText` go to every thumb. **a11y fix**: a number, or no value at all, gives one thumb, where upstream renders two from `[min, max]` that both read the one value; an array renders upstream's thumbs. No attribute is added, no `data-slot` on the Control. Still no `"use client"` and no hook.
- `src/components/switch.tsx`: adds the value `lg` to upstream's `size` (`sm`, `default`), which sets upstream's own `data-size` to `"lg"`. `lg` adds `cn-switch-size-lg` on the track (before the caller's `className`) and `cn-switch-thumb-size-lg` on the thumb, both through `cva` (the style transform only resolves a name that is a plain string); for `sm` and `default` the thumb's class is upstream's string through `cn` with nothing added. In each style the track and thumb are as much over upstream's `default` as `default` is over `sm`, with upstream's travel (restated under `data-checked:`/`data-unchecked:` where upstream sets it per size, so none of it reaches `lg`). The size rules are plain, not under `data-[size=lg]:`: the names are only added for `lg` and no upstream size rule matches `data-size="lg"`, so tailwind-merge lets a plain class of the caller's (such as `h-8`) win over `lg`. Over upstream's own `sm` and `default`, a plain class loses unless written under the same `data-[size=…]:` variant, as upstream writes those sizes. Upstream's travel is a physical `translate-x`, to which the CLI adds an `rtl:` twin only on install; the `lg` rules carry that twin themselves, in the CLI's form (`rtl:<variants>:-translate-x-…`), so the CLI only repeats it. In `luma`, `rhea` and `sera`, where upstream's travel is unsized under `data-checked:` (and `data-unchecked:` in `sera`), the twin has the same specificity and the `rtl` variant sorts after it, so it wins under `dir="rtl"`. The heights are bracket values, so `scripts/style.test.ts` has no row for them; `SwitchSizeInEveryStyle` checks the sizes in the browser. No new attribute name. Upstream's `"use client"` is kept. Upstream's props render upstream's DOM.
- `src/components/textarea.tsx`: adds `size` (`default`, `lg`), `autoGrow` (default `true`, upstream's growing with the text) and `render`. `size="lg"` adds the one name `cn-textarea-size-lg` (`min-h-20` over the component's `min-h-16`, and `cn-textarea`'s horizontal padding plus 0.5; `sera`'s `px-0` stays) and `autoGrow={false}` adds `field-sizing-fixed resize-y` (the same in every style, so plain classes; `resize-y` wins over the `resize-none` of several styles' `cn-textarea`); both go through `cva`, after upstream's classes and before the caller's `className`. `render` replaces the `<textarea>` through `renderElement` from `lib/render` (no hook): the element's own props win and class names merge. No attribute is added. Still no `"use client"` and no hook. Upstream's props render upstream's DOM.
- `src/components/toggle.tsx`: adds the `size` values `icon`, `icon-sm` and `icon-lg` (squares as high as the `default`, `sm` and `lg` sizes) as the names `cn-toggle-size-icon`, `cn-toggle-size-icon-sm` and `cn-toggle-size-icon-lg` in `toggleVariants`, and the generic `Value` (the type of `value`, as in Base UI's `Toggle`), which only changes types. No attribute is added: no `data-variant`, no `data-size`. Still `"use client"`, as upstream. Upstream's props render upstream's DOM.
- `src/components/tooltip.tsx`: adds `spacing` (`default`, `sm`), `anchor`, `collisionPadding`, `container` and `keepMounted` on `TooltipContent`. `spacing="sm"` adds the one name `cn-tooltip-content-spacing-sm` (padding one step under upstream's; upstream's `has-data-[slot=kbd]:pr-1.5` still applies) through `cva`, after upstream's classes and before the caller's `className`, and the content sets `data-spacing` only when the prop is passed. The other four props pass to `Positioner` and `Portal` with no default of ours. Upstream's `"use client"` is kept and there is no hook. `Tooltip` and `TooltipTrigger` take Base UI's generic `Payload` (the type of a handle's payload), which only changes types. Upstream's props render upstream's DOM.
- `src/examples/chart-example.tsx`: `radialChartData[0]!.visitors` (noUncheckedIndexedAccess).
- `src/examples/field-example.tsx`: `temperature[0]!` and `temperature[1]!` in the range label (noUncheckedIndexedAccess).
- `src/examples/sidebar-icon-example.tsx`: `useState(data.teams[0]!)` (noUncheckedIndexedAccess).
- `src/examples/toggle-group-example.tsx`: `setFontWeight(value[0] ?? fontWeight)` (noUncheckedIndexedAccess).
