"use client"

import { cva } from "class-variance-authority"
import { cn } from "cn"
import { useEffect, useRef, useState } from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { useEnclosingField } from "@athene-x/ui/hooks/use-enclosing-field"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { useMergedRefs } from "@athene-x/ui/lib/refs"
import { warnOnce } from "@athene-x/ui/lib/warn"

type TagInputProps = Omit<
  React.ComponentProps<"input">,
  "className" | "value" | "defaultValue" | "onChange" | "type"
> & {
  className?: string
  /** The tags. Use with `onValueChange`. */
  value?: string[]
  /** The tags to start with when uncontrolled. */
  defaultValue?: string[]
  /** Called with the new list whenever a tag is added or removed. */
  onValueChange?: (value: string[]) => void
  /**
   * Submits each tag as its own field with this name, as several
   * `<input name>` would. Read them with `formData.getAll(name)`.
   */
  name?: string
  /** Height of the field. `lg` is as high as a `Button` of size `lg`. */
  controlSize?: "default" | "lg"
  /** Most tags allowed. At the limit, typing stops until one is removed. */
  max?: number
  /** Cleans up typed text before it becomes a tag, such as lowercasing emails. Text is always trimmed. */
  normalize?: (tag: string) => string
  /** Return false to refuse a tag. The text stays in the field, marked invalid. */
  validate?: (tag: string) => boolean
  /** Allow the same tag more than once. */
  allowDuplicates?: boolean
  /** Accessible name of each tag's remove button. */
  removeLabel?: (tag: string) => string
  /** Announced to screen readers when a tag is added. */
  addedLabel?: (tag: string) => string
  /** Announced to screen readers when a tag is removed. */
  removedLabel?: (tag: string) => string
  /** Announced when `validate` refuses a tag. */
  invalidLabel?: (tag: string) => string
  /** Announced when a tag is already in the list. */
  duplicateLabel?: (tag: string) => string
}

const SEPARATORS = /[,;\n\t]+/

const tagInputVariants = cva(
  "cn-tag-input w-full min-w-0 cursor-text has-disabled:cursor-not-allowed has-disabled:opacity-50",
  {
    variants: {
      controlSize: {
        default: "",
        lg: "cn-tag-input-size-lg",
      },
    },
  }
)

/**
 * A field for several short values, such as email recipients or labels.
 * Enter or a comma turns the typed text into a tag; pasting a list adds
 * each item. To pick from a fixed list, use `Combobox` with chips instead.
 */
function TagInput({
  value: valueProp,
  defaultValue = [],
  onValueChange,
  name,
  controlSize = "default",
  max,
  normalize,
  validate,
  allowDuplicates = false,
  removeLabel = (tag) => `Remove ${tag}`,
  addedLabel = (tag) => `Added ${tag}`,
  removedLabel = (tag) => `Removed ${tag}`,
  invalidLabel = (tag) => `${tag} isn't valid`,
  duplicateLabel = (tag) => `${tag} is already added`,
  className,
  disabled: disabledProp,
  readOnly,
  required,
  placeholder,
  "aria-invalid": ariaInvalid,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  onKeyDown,
  onBlur,
  onPaste,
  ref,
  ...props
}: TagInputProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const tags = valueProp ?? uncontrolled
  const [text, setText] = useState("")
  const [refused, setRefused] = useState(false)
  const [announcement, setAnnouncement] = useState("")
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const mergedRef = useMergedRefs(inputRef, ref)
  // The input is not Base UI's, so the Field around it is read from the DOM.
  const field = useEnclosingField(inputRef)
  const disabled = disabledProp ?? field.disabled
  const full = max !== undefined && tags.length >= max
  // Duplicates can be allowed, so a key counts earlier copies of the tag.
  const keys = tags.map(
    (tag, index) =>
      `${tag}#${tags.slice(0, index).filter((t) => t === tag).length}`
  )
  const locked = disabled || readOnly
  // The caller's own props come before the Field's: its name, its
  // description, and whether it is invalid.
  const invalid = refused || (ariaInvalid ?? field.invalid)

  useEffect(() => {
    if (valueProp !== undefined && !onValueChange) {
      warnOnce(
        "TagInput: `value` is set without `onValueChange`, so tags can't be added or removed. Pass `onValueChange`, or use `defaultValue`."
      )
    }
  }, [valueProp, onValueChange])

  const commit = (next: string[], message: string) => {
    if (valueProp === undefined) setUncontrolled(next)
    onValueChange?.(next)
    setAnnouncement(message)
  }

  /** Adds what it can from `raw` and returns the text it couldn't add. */
  const add = (raw: string) => {
    const next = [...tags]
    const added: string[] = []
    let refusal = ""
    let left = ""
    const parts = raw.split(SEPARATORS)
    // The refused tag and everything after it stay in the field, so nothing
    // pasted is lost.
    const leftFrom = (index: number, tag: string) =>
      [tag, ...parts.slice(index + 1).map((part) => part.trim())]
        .filter(Boolean)
        .join(", ")
    for (const [index, part] of parts.entries()) {
      const tag = (normalize ? normalize(part.trim()) : part).trim()
      if (!tag) continue
      // At the limit the rest is dropped: the field is read-only there, so
      // text left in it could not be edited.
      if (max !== undefined && next.length >= max) break
      if (validate && !validate(tag)) {
        refusal = invalidLabel(tag)
        left = leftFrom(index, tag)
        break
      }
      if (!allowDuplicates && next.includes(tag)) {
        refusal = duplicateLabel(tag)
        left = leftFrom(index, tag)
        break
      }
      next.push(tag)
      added.push(tag)
    }
    const message = [...added.map(addedLabel), refusal]
      .filter(Boolean)
      .join(", ")
    if (added.length > 0) {
      commit(next, message)
    } else if (message) {
      setAnnouncement(message)
    }
    setRefused(left !== "")
    return left
  }

  const removeAt = (
    index: number,
    focusAfter: "previous" | "next" | "input"
  ) => {
    const tag = tags[index]
    if (tag === undefined) return
    commit(
      tags.filter((_, i) => i !== index),
      removedLabel(tag)
    )
    requestAnimationFrame(() => {
      const buttons = removeButtons()
      const target =
        focusAfter === "previous"
          ? buttons[index - 1]
          : focusAfter === "next"
            ? buttons[index]
            : undefined
      ;(target ?? inputRef.current)?.focus()
    })
  }

  const removeButtons = () =>
    Array.from(
      rootRef.current?.querySelectorAll<HTMLButtonElement>(
        "[data-slot=tag-input-remove]"
      ) ?? []
    )

  const onTagKeyDown = (event: React.KeyboardEvent, index: number) => {
    const buttons = removeButtons()
    const forward = event.key === "ArrowRight"
    const back = event.key === "ArrowLeft"
    if (back || forward) {
      event.preventDefault()
      const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
      const step = (forward ? 1 : -1) * (rtl ? -1 : 1)
      ;(
        buttons[index + step] ?? (step > 0 ? inputRef.current : buttons[0])
      )?.focus()
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault()
      if (!locked) {
        removeAt(index, event.key === "Backspace" ? "previous" : "next")
      }
    } else if (event.key === "Escape" || event.key === "End") {
      event.preventDefault()
      inputRef.current?.focus()
    }
  }

  return (
    <div
      ref={rootRef}
      data-slot="tag-input"
      onPointerDown={(event) => {
        // Clicking the empty part of the field focuses the text input, as
        // clicking a plain input would.
        if (event.target === event.currentTarget) {
          event.preventDefault()
          inputRef.current?.focus()
        }
      }}
      className={cn(tagInputVariants({ controlSize }), className)}
    >
      {tags.map((tag, index) => (
        <span
          key={keys[index]}
          data-slot="tag-input-tag"
          className="cn-tag-input-tag max-w-full min-w-0"
        >
          <span title={tag} className="min-w-0 truncate">
            {tag}
          </span>
          {!locked && (
            <Button
              data-slot="tag-input-remove"
              variant="ghost"
              size="icon-xs"
              tabIndex={-1}
              aria-label={removeLabel(tag)}
              className="cn-tag-input-remove"
              onClick={() => removeAt(index, "input")}
              onKeyDown={(event) => onTagKeyDown(event, index)}
            >
              <IconPlaceholder
                lucide="XIcon"
                tabler="IconX"
                hugeicons="Cancel01Icon"
                phosphor="XIcon"
                remixicon="RiCloseLine"
                className="pointer-events-none"
              />
            </Button>
          )}
        </span>
      ))}
      <input
        data-slot="tag-input-input"
        enterKeyHint="enter"
        {...props}
        ref={mergedRef}
        type="text"
        disabled={disabled}
        readOnly={readOnly || full}
        placeholder={tags.length === 0 ? placeholder : undefined}
        // Only the text box takes part in validation, and it's empty once
        // its text becomes a tag, so it's required only while there are none.
        required={required && tags.length === 0}
        aria-invalid={invalid && invalid !== "false" ? invalid : undefined}
        aria-label={ariaLabel}
        aria-labelledby={
          ariaLabelledby ??
          (ariaLabel === undefined ? field.labelId : undefined)
        }
        aria-describedby={ariaDescribedby ?? field.describedBy}
        value={text}
        onChange={(event) => {
          const next = event.currentTarget.value
          setRefused(false)
          if (SEPARATORS.test(next)) {
            setText(add(next))
          } else {
            setText(next)
          }
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          // Enter while composing (IME) confirms a candidate, not a tag.
          if (event.defaultPrevented || event.nativeEvent.isComposing) return
          const input = event.currentTarget
          const atStart = input.selectionStart === 0 && input.selectionEnd === 0
          if (event.key === "Enter" && text.trim()) {
            // Keeps Enter from submitting the form while there's a tag to add.
            event.preventDefault()
            setText(add(text))
          } else if (event.key === "Backspace" && text === "" && !locked) {
            const last = tags.length - 1
            if (last >= 0) {
              event.preventDefault()
              commit(tags.slice(0, last), removedLabel(tags[last]!))
            }
          } else if (
            (event.key === "ArrowLeft" || event.key === "ArrowRight") &&
            atStart &&
            tags.length > 0
          ) {
            const rtl = getComputedStyle(input).direction === "rtl"
            if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
              event.preventDefault()
              removeButtons().at(-1)?.focus()
            }
          }
        }}
        onPaste={(event) => {
          onPaste?.(event)
          // A read-only input still gets paste events.
          if (event.defaultPrevented || locked || full) return
          const pasted = event.clipboardData.getData("text")
          if (SEPARATORS.test(pasted)) {
            event.preventDefault()
            // The paste goes where the browser would put it: at the caret,
            // over any selected text.
            const input = event.currentTarget
            const start = input.selectionStart ?? text.length
            const end = input.selectionEnd ?? start
            setText(add(text.slice(0, start) + pasted + text.slice(end)))
          }
        }}
        onBlur={(event) => {
          onBlur?.(event)
          if (text.trim()) setText(add(text))
        }}
        className="min-w-16 flex-1 bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
      />
      {name &&
        tags.map((tag, index) => (
          <input
            key={keys[index]}
            type="hidden"
            name={name}
            value={tag}
            disabled={disabled}
          />
        ))}
      <output
        data-slot="tag-input-announcer"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </output>
    </div>
  )
}

export { TagInput }
export type { TagInputProps }
