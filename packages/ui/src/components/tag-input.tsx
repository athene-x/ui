"use client"

import { Input as InputPrimitive } from "@base-ui/react/input"
import { IconX } from "@tabler/icons-react"
import { useEffect, useRef, useState } from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { cn } from "@athene-x/ui/lib/utils"
import { warnOnce } from "@athene-x/ui/lib/warn"

type TagInputProps = Omit<
  React.ComponentProps<"input">,
  "className" | "value" | "defaultValue" | "onChange" | "size" | "type"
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
  /** Height of the field and its tags. */
  size?: "sm" | "default"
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
  size = "default",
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
  disabled,
  readOnly,
  required,
  placeholder,
  "aria-invalid": ariaInvalid,
  onKeyDown,
  onBlur,
  onPaste,
  ...props
}: TagInputProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const tags = valueProp ?? uncontrolled
  const [text, setText] = useState("")
  const [refused, setRefused] = useState(false)
  const [announcement, setAnnouncement] = useState("")
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const full = max !== undefined && tags.length >= max
  // Duplicates can be allowed, so a key counts earlier copies of the tag.
  const keys = tags.map(
    (tag, index) =>
      `${tag}#${tags.slice(0, index).filter((t) => t === tag).length}`
  )
  const locked = disabled || readOnly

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
      if (max !== undefined && next.length >= max) {
        left = leftFrom(index, tag)
        break
      }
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
      data-size={size}
      data-disabled={disabled || undefined}
      onPointerDown={(event) => {
        // Clicking the empty part of the field focuses the text input, as
        // clicking a plain input would.
        if (event.target === event.currentTarget) {
          event.preventDefault()
          inputRef.current?.focus()
        }
      }}
      className={cn(
        "group/tag-input flex w-full min-w-0 cursor-text flex-wrap items-center gap-1 rounded-md border-(length:--control-border-width) border-input bg-background px-1.5 py-1 text-sm text-foreground shadow-(--control-shadow) transition-colors motion-reduce:transition-none",
        "focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50",
        "has-aria-invalid:border-destructive has-aria-invalid:focus-within:ring-destructive/40 has-data-invalid:border-destructive",
        "data-disabled:cursor-not-allowed data-disabled:bg-muted data-disabled:text-muted-foreground",
        size === "sm" ? "min-h-8" : "min-h-9",
        className
      )}
    >
      {tags.map((tag, index) => (
        <span
          key={keys[index]}
          data-slot="tag-input-tag"
          className={cn(
            // On a disabled field the tag can't share the field's muted
            // background, or its text loses contrast.
            "inline-flex max-w-full min-w-0 items-center gap-0.5 rounded-sm bg-muted ps-2 font-(weight:--control-font-weight) group-data-disabled/tag-input:bg-background",
            size === "sm" ? "min-h-5 text-xs" : "min-h-6",
            locked ? "pe-2" : "pe-0.5"
          )}
        >
          <span className="min-w-0 wrap-anywhere">{tag}</span>
          {!locked && (
            <Button
              data-slot="tag-input-remove"
              variant="ghost"
              size="icon-xs"
              tabIndex={-1}
              aria-label={removeLabel(tag)}
              className={cn("shadow-none", size === "sm" && "size-5")}
              onClick={() => removeAt(index, "input")}
              onKeyDown={(event) => onTagKeyDown(event, index)}
            >
              <IconX aria-hidden="true" />
            </Button>
          )}
        </span>
      ))}
      <InputPrimitive
        ref={inputRef}
        data-slot="tag-input-input"
        disabled={disabled}
        readOnly={readOnly || full}
        placeholder={tags.length === 0 ? placeholder : undefined}
        // Only the text box takes part in validation, and it's empty once
        // its text becomes a tag, so it's required only while there are none.
        required={required && tags.length === 0}
        aria-invalid={refused || ariaInvalid || undefined}
        enterKeyHint="enter"
        {...props}
        value={text}
        onValueChange={(next) => {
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
          } else if (event.key === "ArrowLeft" && atStart && tags.length > 0) {
            const rtl = getComputedStyle(input).direction === "rtl"
            if (!rtl) {
              event.preventDefault()
              removeButtons().at(-1)?.focus()
            }
          } else if (event.key === "ArrowRight" && atStart && tags.length > 0) {
            if (getComputedStyle(input).direction === "rtl") {
              event.preventDefault()
              removeButtons().at(-1)?.focus()
            }
          }
        }}
        onPaste={(event) => {
          onPaste?.(event)
          const pasted = event.clipboardData.getData("text")
          if (!event.defaultPrevented && SEPARATORS.test(pasted)) {
            event.preventDefault()
            setText(add(text + pasted))
          }
        }}
        onBlur={(event) => {
          onBlur?.(event)
          if (text.trim()) setText(add(text))
        }}
        className={cn(
          "min-w-16 flex-1 bg-transparent px-1 outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
          size === "sm" ? "h-5" : "h-6"
        )}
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
