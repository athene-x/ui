"use client"

import { cn } from "cn"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import type * as React from "react"

import { Input } from "@athene-x/ui/components/input"
import {
  caretIndex,
  extract,
  fitSlots,
  formatRaw,
  maskPattern,
  slotCount,
  unmask,
} from "@athene-x/ui/lib/mask"
import { useMergedRefs } from "@athene-x/ui/lib/refs"
import { warnOnce } from "@athene-x/ui/lib/warn"

type InputProps = React.ComponentProps<typeof Input>
type ChangeEvent = Parameters<NonNullable<InputProps["onChange"]>>[0]
type KeyDownEvent = Parameters<NonNullable<InputProps["onKeyDown"]>>[0]

type MaskedInputProps = Omit<
  InputProps,
  "value" | "defaultValue" | "onValueChange" | "type" | "pattern" | "ref"
> & {
  ref?: React.Ref<HTMLInputElement>
  /**
   * The pattern to fill: `#` a digit, `A` a Latin letter, `*` a letter or
   * digit. Anything else is a literal that is inserted for the person. See
   * `masks` in `@athene-x/ui/lib/mask` for Thai phone, ID and card presets.
   */
  mask: string
  /**
   * The value without the mask's literals, such as `0812345678`. It is read
   * as raw, so pass a formatted value through `unmask` first when the mask
   * has literal digits or letters.
   */
  value?: string
  /** The starting value when uncontrolled, raw or formatted. */
  defaultValue?: string
  /**
   * Called with the value without literals. `formatted` is the text the
   * person sees, and `complete` is true once every slot is filled.
   */
  onValueChange?: (
    value: string,
    details: { formatted: string; complete: boolean }
  ) => void
  /** Use `tel` for phone numbers, so autofill and mobile keyboards match. */
  type?: "text" | "tel"
  /**
   * Replaces the generated pattern, which makes an unfinished value fail
   * validation with `patternMismatch`.
   */
  pattern?: string
}

function MaskedInput({
  className,
  mask,
  value,
  defaultValue = "",
  onValueChange,
  onChange,
  onKeyDown,
  onCompositionEnd,
  type = "text",
  pattern,
  placeholder,
  inputMode,
  ref,
  ...props
}: MaskedInputProps) {
  const capacity = slotCount(mask)
  if (capacity === 0) {
    warnOnce(
      `MaskedInput: mask "${mask}" has no slots. Use # for a digit, A for a letter or * for either.`
    )
  }

  const inputRef = useRef<HTMLInputElement | null>(null)
  const mergedRef = useMergedRefs(inputRef, ref)
  const caretBeforeInput = useRef(0)
  const [uncontrolledValue, setUncontrolledValue] = useState(() =>
    unmask(mask, defaultValue)
  )
  const [caret, setCaret] = useState<{ position: number } | null>(null)
  // The text an input method is composing. It is not the mask's to rewrite
  // until the composition ends.
  const [composing, setComposing] = useState<string | null>(null)

  // Already raw: reading it as formatted text again would take a digit that
  // matches one of the mask's literals for that literal and drop it.
  const raw = fitSlots(mask, value ?? uncontrolledValue)
  const formatted = formatRaw(mask, raw)

  // The caret has to move after React writes the new formatted text. A new
  // object each time re-runs this even when the text didn't change, such as
  // when a character was rejected.
  useLayoutEffect(() => {
    const input = inputRef.current
    if (caret && input && input === document.activeElement) {
      input.setSelectionRange(caret.position, caret.position)
    }
  }, [caret])

  // A form's own reset puts the input back to its starting text without a
  // change event, so the form is followed here. It waits a turn because the
  // reset happens after this event, and React would write the old text back.
  // A prevented reset changes nothing.
  const controlled = value !== undefined
  const defaultRaw = unmask(mask, defaultValue)
  useEffect(() => {
    const form = inputRef.current?.form
    if (!form || controlled) return
    let timer: ReturnType<typeof setTimeout> | undefined
    function handleReset(event: Event) {
      clearTimeout(timer)
      timer = setTimeout(() => {
        // Read a turn later: a handler that prevents the reset (React's
        // `onReset`) runs after this listener.
        if (event.defaultPrevented) return
        setUncontrolledValue(defaultRaw)
        setComposing(null)
      })
    }
    form.addEventListener("reset", handleReset)
    return () => {
      form.removeEventListener("reset", handleReset)
      clearTimeout(timer)
    }
  }, [controlled, defaultRaw])

  function handleChange(event: ChangeEvent) {
    if ((event.nativeEvent as InputEvent).isComposing) {
      setComposing(event.currentTarget.value)
      onChange?.(event)
      return
    }
    commit(
      event.currentTarget,
      (event.nativeEvent as InputEvent).inputType ?? "",
      () => onChange?.(event)
    )
  }

  function commit(
    input: HTMLInputElement,
    inputType: string,
    notifyChange?: () => void
  ) {
    setComposing(null)
    const text = input.value
    const cursor = input.selectionStart ?? text.length

    const next = extract(mask, text)
    let nextRaw = next.raw
    let before = extract(mask, text.slice(0, cursor)).raw.length
    let position: number | undefined

    if (next.overflow && !inputType.startsWith("insertFrom")) {
      // Typing into a full field would push the last character out of view.
      nextRaw = raw
      position = caretBeforeInput.current
    } else if (nextRaw === raw && text.length < formatted.length) {
      // Only a literal was deleted, which the next format would put back, so
      // delete the character on the other side of it instead.
      if (inputType === "deleteContentBackward" && before > 0) {
        nextRaw = raw.slice(0, before - 1) + raw.slice(before)
        before--
      } else if (inputType === "deleteContentForward") {
        nextRaw = raw.slice(0, before) + raw.slice(before + 1)
      }
    } else if (
      nextRaw === raw &&
      text.length > formatted.length &&
      inputType === "insertText" &&
      cursor > 0
    ) {
      // The typed character was read as the mask's next literal. When it
      // also fits the slot after it, it's meant as the value: a literal is
      // never typed, only inserted.
      const typed = raw.slice(0, before) + text[cursor - 1] + raw.slice(before)
      if (fitSlots(mask, typed) === typed) {
        nextRaw = typed
        before++
      }
    }

    const nextFormatted = formatRaw(mask, nextRaw)
    setCaret({
      position:
        position ??
        caretIndex(mask, nextFormatted.length, Math.min(before, capacity)),
    })
    if (value === undefined) setUncontrolledValue(nextRaw)
    notifyChange?.()
    if (nextRaw !== raw) {
      onValueChange?.(nextRaw, {
        formatted: nextFormatted,
        complete: nextRaw.length === capacity,
      })
    }
  }

  const digitsOnly = [...mask].every((char) => char !== "A" && char !== "*")

  return (
    <Input
      // In a right-to-left page a type="text" input shows the groups of digits
      // in reverse order. `plaintext` takes the direction of the paragraph
      // from its first character, so digits read left to right, and
      // `text-align: start` follows that direction, which would leave the
      // value on the left; it has to align to the end of the page itself.
      // `rtl:text-right` is physical on purpose. The caller's `className`
      // wins, except that a plain `text-left` or `text-center` loses to
      // `rtl:text-right` in a right-to-left page: override it with the `rtl:`
      // variant.
      className={cn(
        "[unicode-bidi:plaintext] placeholder:[unicode-bidi:plaintext] rtl:text-right",
        className
      )}
      data-complete={(capacity > 0 && raw.length === capacity) || undefined}
      type={type}
      inputMode={inputMode ?? (digitsOnly ? "numeric" : undefined)}
      pattern={pattern ?? maskPattern(mask)}
      placeholder={placeholder ?? mask.replace(/#/g, "0").replace(/\*/g, "X")}
      {...props}
      ref={mergedRef}
      value={composing ?? formatted}
      onChange={handleChange}
      onCompositionEnd={(event) => {
        onCompositionEnd?.(event)
        if (composing !== null) commit(event.currentTarget, "")
      }}
      onKeyDown={(event: KeyDownEvent) => {
        caretBeforeInput.current = event.currentTarget.selectionStart ?? 0
        onKeyDown?.(event)
      }}
    />
  )
}

export { MaskedInput }
export type { MaskedInputProps }
