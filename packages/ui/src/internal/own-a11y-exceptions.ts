// "<Component>/<Example> <mode>" -> axe rules turned off for that example of
// ours (src/components/*.examples.tsx) in the smoke suite, in the styles
// listed only. Kept apart from src/examples/a11y-exceptions.ts, which is for
// upstream's examples. Two reasons are allowed, and each entry says which:
// (a) the example shows a disabled control, which WCAG 1.4.3 exempts from
//     contrast; (b) upstream's own styling fails the rule, shown by axe
//     failing the same rule on the bare upstream component in the same state
//     (Input, InputGroup or outline Button with a value inside an invalid
//     upstream Field; Avatar with a fallback; Kbd), in the same styles and
//     mode.
//     A failure our styling causes gets no entry.
// Each comment names the failing selector. An entry that finds nothing any
// more fails the smoke run, as upstream's do.
import { STYLES, type StyleName } from "../../scripts/styles.ts"

type A11yException = { rule: string; styles: readonly StyleName[] }

const contrast = (styles: readonly StyleName[]): readonly A11yException[] => [
  { rule: "color-contrast", styles },
]

export const ownA11yExceptions: Record<string, readonly A11yException[]> = {
  // (a) The tags of a disabled field are dimmed to 50%: the tag text
  // (span.truncate) is under 4.5:1. Light in every style, dark in luma and
  // rhea.
  "TagInput/Disabled light": contrast(STYLES),
  "TagInput/Disabled dark": contrast(["luma", "rhea"]),
  // (b) The value of an invalid control in an invalid Field takes upstream's
  // destructive text. Bare upstream Button variant="outline" aria-invalid in
  // Field data-invalid fails the same in maia light only. Selector: the
  // trigger's value span (#…value).
  "DatePicker/Invalid light": contrast(["maia"]),
  // (b) As DatePicker: the outline Button's text (#…text), maia light.
  "FileUpload/Invalid light": contrast(["maia"]),
  // (b) The input (#mask-invalid). Bare upstream Input aria-invalid with a
  // value in Field data-invalid fails the same in maia, luma and rhea light.
  "MaskedInput/Invalid light": contrast(["maia", "luma", "rhea"]),
  // (b) The input (#number-invalid) in its InputGroup. Bare upstream
  // InputGroupInput aria-invalid with a value in Field data-invalid fails the
  // same in maia, luma and rhea light.
  "NumberField/Invalid light": contrast(["maia", "luma", "rhea"]),
  // (b) As NumberField: the input (#time-invalid), maia, luma and rhea light.
  "TimePicker/Invalid light": contrast(["maia", "luma", "rhea"]),
  // (b) The avatars' fallback initials (span[data-slot=avatar-fallback],
  // .bg-muted). A bare upstream Avatar size="sm" with an AvatarFallback fails
  // the same in every style, light only, as upstream's AvatarLight does.
  "Timeline/WithAvatars light": contrast(STYLES),
  // (b) The key caps (kbd[data-slot=kbd], .bg-muted), default and lg. A bare
  // upstream KbdGroup of Kbd fails the same in every style, light only, as
  // upstream's KbdLight does; `lg` changes only the cap's height and width.
  "Kbd/Sizes light": contrast(STYLES),
}
