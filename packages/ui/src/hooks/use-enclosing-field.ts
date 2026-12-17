import * as React from "react"

export type EnclosingField = {
  labelId: string | undefined
  describedBy: string | undefined
  invalid: boolean
  disabled: boolean
}

const outsideField: EnclosingField = {
  labelId: undefined,
  describedBy: undefined,
  invalid: false,
  disabled: false,
}

const isSet = (element: Element, name: string) => {
  const value = element.getAttribute(name)
  return value !== null && value !== "false"
}

/**
 * Reads the Field around a control that Base UI does not wire: its own label,
 * the ids of its own description and error, and whether it is invalid or
 * disabled. It follows the Field as these change.
 *
 * It reads the DOM, so a plain Field gives what the caller set on it (ids and
 * attributes) and a Field connected to Base UI gives what Base UI set.
 */
export function useEnclosingField(
  control: React.RefObject<HTMLElement | null>
): EnclosingField {
  const [field, setField] = React.useState(outsideField)

  React.useEffect(() => {
    const root = control.current?.closest('[data-slot="field"]')
    if (!root) return
    const own = (element: Element) =>
      element.closest('[data-slot="field"]') === root
    const read = () => {
      const label = Array.from(
        root.querySelectorAll('[data-slot="field-label"]')
      )
        .filter(own)
        .find((element) => element.id)
      const describedBy = Array.from(
        root.querySelectorAll(
          '[data-slot="field-description"], [data-slot="field-error"]'
        )
      )
        .filter(own)
        .map((element) => element.id)
        .filter(Boolean)
        .join(" ")
      const next: EnclosingField = {
        labelId: label?.id || undefined,
        describedBy: describedBy || undefined,
        invalid: isSet(root, "data-invalid"),
        disabled: isSet(root, "data-disabled"),
      }
      setField((current) =>
        current.labelId === next.labelId &&
        current.describedBy === next.describedBy &&
        current.invalid === next.invalid &&
        current.disabled === next.disabled
          ? current
          : next
      )
    }
    read()
    const observer = new MutationObserver(read)
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-invalid", "data-disabled", "id"],
    })
    return () => observer.disconnect()
  }, [control])

  return field
}

/**
 * True when a `<label for>` names the control but the control cannot use it:
 * the Field has no label with an `id`, and the caller gave no `aria-label`
 * or `aria-labelledby`. The control's own name (label plus value or button
 * text) then drops the label, or the label drops the visible words.
 */
export function labelWithoutId(
  control: HTMLElement | null,
  named: { ariaLabel?: string; ariaLabelledby?: string }
): boolean {
  if (!control || named.ariaLabel !== undefined) return false
  if (named.ariaLabelledby !== undefined) return false
  if (!(control as HTMLButtonElement).labels?.length) return false
  const root = control.closest('[data-slot="field"]')
  const hasId = Array.from(
    root?.querySelectorAll('[data-slot="field-label"]') ?? []
  ).some(
    (element) => element.id && element.closest('[data-slot="field"]') === root
  )
  return !hasId
}
