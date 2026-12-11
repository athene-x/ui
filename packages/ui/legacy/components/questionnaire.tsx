"use client"

import { Questionnaire as Primitive } from "@shadcn/react/questionnaire"
import { IconCheck } from "@tabler/icons-react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { cn } from "@athene-x/ui/lib/utils"

function Questionnaire({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof Primitive.Root> & {
  /** Padding around the current question and its controls. */
  size?: "sm" | "default"
}) {
  return (
    <Primitive.Root
      data-slot="questionnaire"
      data-size={size}
      {...props}
      className={cn(
        "group/questionnaire grid w-full min-w-0 gap-4 rounded-xl border-(length:--surface-border-width) border-border bg-card text-sm text-card-foreground shadow-(--surface-shadow)",
        size === "sm" ? "p-4" : "p-6",
        className
      )}
    />
  )
}

function QuestionnaireProgress({
  className,
  children,
  render,
  progressLabel = "Questionnaire progress",
  stepLabel = (current, total) => `Question ${current} of ${total}`,
  ...props
}: React.ComponentProps<typeof Primitive.Progress> & {
  progressLabel?: string
  /** Formats the current question and total for both display and screen readers. */
  stepLabel?: (current: number, total: number) => string
}) {
  return (
    <Primitive.Progress
      data-slot="questionnaire-progress"
      aria-label={progressLabel}
      {...props}
      className={cn(
        "min-w-0 text-sm wrap-anywhere text-muted-foreground tabular-nums",
        className
      )}
      render={
        render ??
        ((elementProps, state) => {
          const label =
            state.total > 0 ? stepLabel(state.current, state.total) : undefined
          return (
            <div {...elementProps} aria-valuetext={label}>
              {children ?? label}
            </div>
          )
        })
      }
    />
  )
}

function QuestionnaireItem({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item
      data-slot="questionnaire-item"
      {...props}
      className={cn(
        "grid min-w-0 gap-3 border-0 p-0 outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        className
      )}
    />
  )
}

function QuestionnaireTitle({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Title>) {
  return (
    <Primitive.Title
      data-slot="questionnaire-title"
      {...props}
      className={cn(
        "mb-2 w-full min-w-0 text-base font-semibold wrap-anywhere text-foreground",
        className
      )}
    />
  )
}

function QuestionnaireDescription({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Description>) {
  return (
    <Primitive.Description
      data-slot="questionnaire-description"
      {...props}
      className={cn(
        "text-sm/relaxed wrap-anywhere text-muted-foreground",
        className
      )}
    />
  )
}

function QuestionnaireChoices({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Choices>) {
  return (
    <Primitive.Choices
      data-slot="questionnaire-choices"
      {...props}
      className={cn("grid min-w-0 gap-2", className)}
    />
  )
}

function QuestionnaireChoice({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Primitive.Choice>) {
  return (
    <Primitive.Choice
      data-slot="questionnaire-choice"
      {...props}
      className={cn(
        "group/questionnaire-choice flex min-h-9 min-w-0 cursor-pointer items-start gap-2 rounded-md border-(length:--control-border-width) border-input bg-background px-3 py-2 text-sm text-foreground shadow-(--control-shadow) hover:bg-muted has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring/50 data-invalid:border-destructive motion-safe:transition-colors data-checked:border-primary data-checked:bg-accent data-checked:text-accent-foreground data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
    >
      <Primitive.ChoiceInput
        data-slot="questionnaire-choice-input"
        className="sr-only"
      />
      <span
        aria-hidden="true"
        data-slot="questionnaire-choice-indicator"
        className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-sm border-(length:--control-border-width) border-input bg-background text-primary-foreground group-data-[type=radio]/questionnaire-choice:rounded-full group-data-checked/questionnaire-choice:border-primary group-data-checked/questionnaire-choice:bg-primary"
      >
        <span className="hidden size-1.5 rounded-full bg-current group-data-checked/questionnaire-choice:group-data-[type=radio]/questionnaire-choice:block" />
        <IconCheck className="hidden size-3 group-data-checked/questionnaire-choice:group-data-[type=checkbox]/questionnaire-choice:block" />
      </span>
      <Primitive.ChoiceLabel
        data-slot="questionnaire-choice-label"
        className="grid min-w-0 flex-1 gap-0.5 wrap-anywhere"
      >
        {children}
      </Primitive.ChoiceLabel>
      <Primitive.ChoiceShortcut
        aria-hidden="true"
        data-slot="questionnaire-choice-shortcut"
        className="ms-auto hidden min-w-5 shrink-0 rounded-sm border-(length:--control-border-width) border-border bg-background px-1 text-center font-mono text-xs text-muted-foreground group-data-[shortcut]/questionnaire-choice:block"
      />
    </Primitive.Choice>
  )
}

function QuestionnaireChoiceDescription({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="questionnaire-choice-description"
      {...props}
      className={cn("text-sm wrap-anywhere text-muted-foreground", className)}
    />
  )
}

function QuestionnaireInput({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Input>) {
  return (
    <Primitive.Input
      data-slot="questionnaire-input"
      {...props}
      className={cn(
        "h-9 w-full min-w-0 rounded-md border-(length:--control-border-width) border-input bg-background px-3 text-sm text-foreground shadow-(--control-shadow) outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 motion-safe:transition-colors",
        className
      )}
    />
  )
}

function QuestionnaireError({
  children,
  className,
  errorLabel = "Check your answer to continue.",
  ...props
}: React.ComponentProps<typeof Primitive.Error> & {
  /** Fallback validation text when no explicit message is supplied. */
  errorLabel?: string
}) {
  return (
    <Primitive.Error
      data-slot="questionnaire-error"
      {...props}
      className={cn(
        "text-sm wrap-anywhere text-[color:color-mix(in_oklab,var(--destructive)_75%,var(--foreground))]",
        className
      )}
    >
      {children ?? errorLabel}
    </Primitive.Error>
  )
}

function QuestionnaireActions({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="questionnaire-actions"
      {...props}
      className={cn(
        "flex min-w-0 flex-wrap items-center justify-end gap-2",
        className
      )}
    />
  )
}

type NavigationProps = React.ComponentProps<typeof Primitive.Next> &
  Pick<React.ComponentProps<typeof Button>, "size" | "variant">
type NavigationButtonProps = NavigationProps &
  Pick<React.ComponentProps<typeof Button>, "loading" | "loadingLabel"> & {
    primitive: typeof Primitive.Next
    slot: string
  }

function NavigationButton({
  primitive: Control,
  slot,
  size,
  variant,
  loading,
  loadingLabel,
  className,
  ...props
}: NavigationButtonProps) {
  return (
    <Control
      {...props}
      data-slot={slot}
      className={cn("max-w-full whitespace-normal", className)}
      render={
        <Button
          size={size}
          variant={variant}
          loading={loading}
          loadingLabel={loadingLabel}
        />
      }
    />
  )
}

function QuestionnairePrevious({
  children,
  className,
  previousLabel = "Previous",
  variant = "outline",
  ...props
}: NavigationProps & { previousLabel?: string }) {
  return (
    <NavigationButton
      primitive={Primitive.Previous}
      slot="questionnaire-previous"
      variant={variant}
      className={cn("me-auto", className)}
      {...props}
    >
      {children ?? previousLabel}
    </NavigationButton>
  )
}

function QuestionnaireSkip({
  children,
  skipLabel = "Skip",
  variant = "outline",
  ...props
}: NavigationProps & { skipLabel?: string }) {
  return (
    <NavigationButton
      primitive={Primitive.Skip}
      slot="questionnaire-skip"
      variant={variant}
      {...props}
    >
      {children ?? skipLabel}
    </NavigationButton>
  )
}

function QuestionnaireNext({
  children,
  nextLabel = "Next",
  ...props
}: NavigationProps & { nextLabel?: string }) {
  return (
    <NavigationButton
      primitive={Primitive.Next}
      slot="questionnaire-next"
      {...props}
    >
      {children ?? nextLabel}
    </NavigationButton>
  )
}

function QuestionnaireSubmit({
  children,
  submitLabel = "Submit",
  loading = false,
  loadingLabel = "Submitting",
  ...props
}: NavigationProps & {
  /** Shows a spinner and blocks resubmitting while the answers are sent. */
  loading?: boolean
  /** Announced to screen readers while loading. */
  loadingLabel?: string
  submitLabel?: string
}) {
  return (
    <NavigationButton
      primitive={Primitive.Submit}
      slot="questionnaire-submit"
      loading={loading}
      loadingLabel={loadingLabel}
      {...props}
    >
      {children ?? submitLabel}
    </NavigationButton>
  )
}

export type {
  QuestionnaireChoiceDefinition,
  QuestionnaireItemDefinition,
} from "@shadcn/react/questionnaire"
export {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
}
