"use client"

import { useLayoutEffect, useRef, useState } from "react"
import type * as React from "react"

import { Input } from "@athene-x/ui/components/input"
import {
  applyMask,
  caretIndex,
  extract,
  maskPattern,
  slotCount,
  unmask,
} from "@athene-x/ui/lib/mask"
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
  /** The value without the mask's literals, such as `0812345678`. */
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

function setRefs<T>(value: T | null, ...refs: (React.Ref<T> | undefined)[]) {
  for (const ref of refs) {
    if (typeof ref === "function") ref(value)
    else if (ref) ref.current = value
  }
}

function MaskedInput({
  mask,
  value,
  defaultValue = "",
  onValueChange,
  onChange,
  onKeyDown,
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
  const caretBeforeInput = useRef(0)
  const [uncontrolledValue, setUncontrolledValue] = useState(() =>
    unmask(mask, defaultValue)
  )
  const [caret, setCaret] = useState<{ position: number } | null>(null)

  const raw = unmask(mask, value ?? uncontrolledValue)
  const formatted = applyMask(mask, raw)

  // The caret has to move after React writes the new formatted text. A new
  // object each time re-runs this even when the text didn't change, such as
  // when a character was rejected.
  useLayoutEffect(() => {
    const input = inputRef.current
    if (caret && input && input === document.activeElement) {
      input.setSelectionRange(caret.position, caret.position)
    }
  }, [caret])

  function handleChange(event: ChangeEvent) {
    const input = event.currentTarget
    const text = input.value
    const cursor = input.selectionStart ?? text.length
    const inputType = (event.nativeEvent as InputEvent).inputType ?? ""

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
    }

    const nextFormatted = applyMask(mask, nextRaw)
    setCaret({
      position:
        position ??
        caretIndex(mask, nextFormatted.length, Math.min(before, capacity)),
    })
    if (value === undefined) setUncontrolledValue(nextRaw)
    onChange?.(event)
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
      data-slot="masked-input"
      data-complete={raw.length === capacity || undefined}
      type={type}
      inputMode={inputMode ?? (digitsOnly ? "numeric" : undefined)}
      pattern={pattern ?? maskPattern(mask)}
      placeholder={placeholder ?? mask.replace(/#/g, "0").replace(/\*/g, "X")}
      {...props}
      ref={(node: HTMLInputElement | null) => {
        inputRef.current = node
        setRefs(node, ref)
      }}
      value={formatted}
      onChange={handleChange}
      onKeyDown={(event: KeyDownEvent) => {
        caretBeforeInput.current = event.currentTarget.selectionStart ?? 0
        onKeyDown?.(event)
      }}
    />
  )
}

export { MaskedInput }
export type { MaskedInputProps }
