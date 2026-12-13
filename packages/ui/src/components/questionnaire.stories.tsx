import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { Questionnaire as QuestionnairePrimitive } from "@shadcn/react/questionnaire"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { useState } from "react"
import * as React from "react"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"

import { Card } from "@athene-x/ui/components/card"
import {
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
  type QuestionnaireChoiceDefinition,
  type QuestionnaireItemDefinition,
} from "@athene-x/ui/components/questionnaire"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  releasePointer,
  snapshot,
  type Snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Questionnaire",
  component: Questionnaire,
  // A pointer left over a choice by an earlier story would hover it: upstream's
  // hover tint changes the snapshot and, in some styles, the contrast of a
  // choice description. Start each story with the pointer off the content.
  beforeEach: releasePointer,
} satisfies Meta<typeof Questionnaire>

export default meta
type Story = StoryObj<typeof meta>

export const Steps: Story = {
  render: function Example() {
    const [submitted, setSubmitted] = useState("")
    return (
      <Questionnaire
        className="w-64 max-w-full"
        aria-label="Support survey"
        appearance="outline"
        shortcuts="numbers"
        onSubmit={(event) => {
          event.preventDefault()
          const values = new FormData(event.currentTarget)
          setSubmitted(
            `${values.get("topic")}: ${values.getAll("channels").join(", ")}`
          )
        }}
      >
        <QuestionnaireProgress
          stepLabel={(current, total) => `Step ${current} of ${total}`}
        />
        <QuestionnaireItem name="topic" required>
          <QuestionnaireTitle>What can we help with?</QuestionnaireTitle>
          <QuestionnaireDescription>
            Choose the topic that best fits.
          </QuestionnaireDescription>
          <QuestionnaireChoices>
            <QuestionnaireChoice value="billing">
              Billing
              <QuestionnaireChoiceDescription>
                Invoices or payment details
              </QuestionnaireChoiceDescription>
            </QuestionnaireChoice>
            <QuestionnaireChoice value="exports" disabled>
              Exports
            </QuestionnaireChoice>
          </QuestionnaireChoices>
          <QuestionnaireError errorLabel="Select a topic to continue." />
        </QuestionnaireItem>
        <QuestionnaireItem name="reference">
          <QuestionnaireTitle>Add a reference</QuestionnaireTitle>
          <QuestionnaireInput aria-label="Reference number" />
        </QuestionnaireItem>
        <QuestionnaireItem name="channels" multiple required>
          <QuestionnaireTitle>Where should we follow up?</QuestionnaireTitle>
          <QuestionnaireChoices>
            <QuestionnaireChoice value="email">Email</QuestionnaireChoice>
            <QuestionnaireChoice value="portal">
              Customer portal
            </QuestionnaireChoice>
          </QuestionnaireChoices>
          <QuestionnaireError />
        </QuestionnaireItem>
        <QuestionnaireActions>
          <QuestionnairePrevious />
          <QuestionnaireSkip />
          <QuestionnaireNext />
          <QuestionnaireSubmit
            loading={submitted !== ""}
            loadingLabel="Sending answers"
          />
        </QuestionnaireActions>
        <output>{submitted}</output>
      </Questionnaire>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const form = canvas.getByRole("form", { name: "Support survey" })
    const progress = within(form).getByRole("progressbar")
    await expect(progress).toHaveAttribute("aria-valuetext", "Step 1 of 3")
    await expect(progress).toHaveTextContent("Step 1 of 3")
    // nova's card padding, from `appearance="outline"`.
    await expect(getComputedStyle(form).paddingLeft).toBe("16px")
    const next = within(form).getByRole("button", { name: "Next" })
    await expect(
      within(form).getByRole("radio", { name: "Exports" })
    ).toBeDisabled()
    await userEvent.click(next)
    await expect(within(form).getByRole("alert")).toHaveTextContent(
      "Select a topic to continue."
    )
    await userEvent.click(within(form).getByText("Billing"))
    await expect(
      within(form).getByRole("radio", { name: /Billing/ })
    ).toBeChecked()
    await userEvent.click(next)
    await expect(progress).toHaveAttribute("aria-valuetext", "Step 2 of 3")
    await expect(
      within(form).getByRole("textbox", { name: "Reference number" })
    ).toBeVisible()
    await userEvent.click(
      within(form).getByRole("button", { name: "Previous" })
    )
    await expect(
      within(form).getByRole("radio", { name: /Billing/ })
    ).toBeChecked()
    await userEvent.click(within(form).getByRole("button", { name: "Next" }))
    await userEvent.click(within(form).getByRole("button", { name: "Skip" }))
    await expect(progress).toHaveAttribute("aria-valuetext", "Step 3 of 3")
    await userEvent.click(within(form).getByText("Email", { exact: true }))
    await userEvent.click(
      within(form).getByText("Customer portal", { exact: true })
    )
    await userEvent.click(within(form).getByRole("button", { name: "Submit" }))
    await expect(within(form).getByRole("status")).toHaveTextContent(
      "billing: email, portal"
    )
    const submit = within(form).getByRole("button", { name: "Submit" })
    await expect(submit).toHaveAttribute("aria-busy", "true")
    await expect(submit).toHaveAttribute("aria-disabled", "true")
    await expect(within(form).getByText("Sending answers")).toHaveAttribute(
      "aria-live",
      "polite"
    )
  }),
}

export const LetterShortcuts: Story = {
  render: () => (
    <Questionnaire aria-label="Priority" shortcuts="letters" className="w-72">
      <QuestionnaireItem name="priority" required>
        <QuestionnaireTitle>How urgent is this?</QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="low">Low</QuestionnaireChoice>
          <QuestionnaireChoice value="high">High</QuestionnaireChoice>
        </QuestionnaireChoices>
      </QuestionnaireItem>
      <QuestionnaireItem name="note">
        <QuestionnaireTitle>Anything else?</QuestionnaireTitle>
        <QuestionnaireInput aria-label="Note" />
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnaireNext />
        <QuestionnaireSubmit />
      </QuestionnaireActions>
    </Questionnaire>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const shortcuts = [
      ...canvasElement.querySelectorAll(
        "[data-slot=questionnaire-choice-shortcut]"
      ),
    ]
    await expect(shortcuts.map((key) => key.textContent)).toEqual(["A", "B"])
    // shadcn's key cap, shown (a flex item, so `inline-flex` computes as flex).
    await expect(getComputedStyle(shortcuts[0]!).display).toBe("flex")

    const high = canvas.getByRole("radio", { name: /High/ })
    canvas.getByRole("radio", { name: /Low/ }).focus()
    await userEvent.keyboard("b")
    await expect(high).toBeChecked()
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("textbox", { name: "Note" })).toBeVisible()
  }),
}

export const Controlled: Story = {
  render: function Example() {
    const [item, setItem] = useState("plan")
    return (
      <div className="grid w-72 gap-2">
        <Questionnaire aria-label="Upgrade" item={item} onItemChange={setItem}>
          <QuestionnaireItem name="plan">
            <QuestionnaireTitle>Which plan?</QuestionnaireTitle>
            <QuestionnaireChoices>
              <QuestionnaireChoice value="team">Team</QuestionnaireChoice>
            </QuestionnaireChoices>
          </QuestionnaireItem>
          <QuestionnaireItem name="seats">
            <QuestionnaireTitle>How many seats?</QuestionnaireTitle>
            <QuestionnaireInput aria-label="Seats" type="number" />
          </QuestionnaireItem>
          <QuestionnaireActions>
            <QuestionnairePrevious />
            <QuestionnaireNext />
            <QuestionnaireSubmit />
          </QuestionnaireActions>
        </Questionnaire>
        <p>Current: {item}</p>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.getByText("Current: plan")).toBeInTheDocument()
    await expect(canvas.queryByRole("button", { name: "Previous" })).toBeNull()
    await expect(canvas.getByRole("button", { name: "Next" })).toBeVisible()
    await userEvent.click(canvas.getByText("Team"))
    await userEvent.click(canvas.getByRole("button", { name: "Next" }))
    await expect(canvas.getByText("Current: seats")).toBeInTheDocument()
    await expect(
      canvas.getByRole("spinbutton", { name: "Seats" })
    ).toBeVisible()
    await expect(canvas.queryByRole("button", { name: "Next" })).toBeNull()
    await expect(canvas.getByRole("button", { name: "Previous" })).toBeVisible()
    await expect(
      canvas.getByRole("button", { name: "Submit" })
    ).toBeInTheDocument()
  }),
}

export const RequiredMultiple: Story = {
  render: () => (
    <Questionnaire aria-label="Integrations" className="w-72">
      <QuestionnaireItem name="tools" multiple required>
        <QuestionnaireTitle>Which tools do you use?</QuestionnaireTitle>
        <QuestionnaireDescription>
          Pick all that apply.
        </QuestionnaireDescription>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="slack">Slack</QuestionnaireChoice>
          <QuestionnaireChoice value="line">LINE</QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnaireSubmit />
      </QuestionnaireActions>
    </Questionnaire>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const slack = canvas.getByRole("checkbox", { name: "Slack" })
    const group = canvas.getByRole("group", { name: /Which tools/ })
    await expect(group).toHaveAccessibleDescription(/Pick all that apply/)

    await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
    // The primitive's own text for a required question.
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Choose an answer to continue."
    )
    const choice = slack.closest("[data-slot=questionnaire-choice]")!
    await expect(choice).toHaveAttribute("data-invalid")

    await userEvent.click(canvas.getByText("Slack"))
    await userEvent.click(canvas.getByText("LINE"))
    await expect(slack).toBeChecked()
    await expect(canvas.getByRole("checkbox", { name: "LINE" })).toBeChecked()
    const indicator = choice.querySelector(
      "[data-slot=questionnaire-choice-indicator]"
    )!
    // nova's indicator, square for a checkbox.
    await expect(indicator.getBoundingClientRect().width).toBe(16)
    await expect(getComputedStyle(indicator).borderRadius).toBe("4px")
  }),
}

export const LongContentNarrow: Story = {
  render: () => (
    <Questionnaire
      aria-label="Narrow"
      appearance="outline"
      spacing="sm"
      className="w-56"
    >
      <QuestionnaireProgress />
      <QuestionnaireItem name="reason">
        <QuestionnaireTitle>
          Why did you decide to cancel the Northwind Logistics International
          subscription this month?
        </QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="price">
            Pricing-was-too-high-for-our-current-team-size-and-budget
            <QuestionnaireChoiceDescription>
              We compared it against three alternative vendors before deciding.
            </QuestionnaireChoiceDescription>
          </QuestionnaireChoice>
        </QuestionnaireChoices>
      </QuestionnaireItem>
      <QuestionnaireItem name="other">
        <QuestionnaireTitle>Other</QuestionnaireTitle>
        <QuestionnaireInput aria-label="Other" />
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnaireSkip>Skip</QuestionnaireSkip>
        <QuestionnaireNext>Continue</QuestionnaireNext>
      </QuestionnaireActions>
    </Questionnaire>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const form = canvas.getByRole("form", { name: "Narrow" })
    await expect(form.scrollWidth).toBeLessThanOrEqual(form.clientWidth)
    const box = form.getBoundingClientRect()
    for (const button of canvas.getAllByRole("button")) {
      await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(
        box.right
      )
    }
    const choice = canvas
      .getByRole("radio", { name: /Pricing/ })
      .closest("[data-slot=questionnaire-choice]")!
    await expect(choice.getBoundingClientRect().right).toBeLessThanOrEqual(
      box.right
    )
  }),
}

export const Translated: Story = {
  render: () => (
    <div className="grid w-80 gap-4">
      <TranslatedSurvey />
      {/* The same questions without our props, for the English texts. */}
      <Questionnaire data-testid="english">
        <QuestionnaireProgress />
        <QuestionnaireItem name="rating" required>
          <QuestionnaireTitle>Rating</QuestionnaireTitle>
          <QuestionnaireChoices>
            <QuestionnaireChoice value="yes">Yes</QuestionnaireChoice>
          </QuestionnaireChoices>
          <QuestionnaireError />
        </QuestionnaireItem>
        <QuestionnaireItem name="comment">
          <QuestionnaireTitle>Comment</QuestionnaireTitle>
          <QuestionnaireInput aria-label="Comment" />
        </QuestionnaireItem>
        <QuestionnaireActions>
          <QuestionnairePrevious />
          <QuestionnaireSkip />
          <QuestionnaireNext />
          <QuestionnaireSubmit />
        </QuestionnaireActions>
      </Questionnaire>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const english = /Next|Previous|Skip|Submit|Question|Choose/
    await expect(
      within(canvas.getByTestId("english")).queryAllByText(english)
    ).toHaveLength(6)
    const form = canvas.getByRole("form", { name: "แบบสำรวจ" })
    const progress = within(form).getByRole("progressbar", {
      name: "ความคืบหน้า",
    })
    await expect(progress).toHaveAttribute("aria-valuetext", "ข้อ 1 จาก 2")
    await expect(progress).toHaveTextContent("ข้อ 1 จาก 2")
    await userEvent.click(within(form).getByRole("button", { name: "ถัดไป" }))
    await expect(within(form).getByRole("alert")).toHaveTextContent(
      "กรุณาเลือกคำตอบ"
    )
    await userEvent.click(within(form).getByText("พอใจ"))
    await userEvent.click(within(form).getByRole("button", { name: "ถัดไป" }))
    await expect(progress).toHaveTextContent("ข้อ 2 จาก 2")
    await expect(
      within(form).getByRole("button", { name: "ย้อนกลับ" })
    ).toBeVisible()
    await expect(
      within(form).getByRole("button", { name: "ข้าม" })
    ).toBeVisible()
    await expect(within(form).getByRole("button", { name: "ส่ง" })).toBeVisible()
    await expect(within(form).queryByText(english)).toBeNull()
  }),
}

function TranslatedSurvey() {
  return (
    <Questionnaire aria-label="แบบสำรวจ">
      <QuestionnaireProgress
        progressLabel="ความคืบหน้า"
        stepLabel={(current, total) => `ข้อ ${current} จาก ${total}`}
      />
      <QuestionnaireItem name="rating" required>
        <QuestionnaireTitle>พอใจกับบริการหรือไม่</QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="yes">พอใจ</QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError errorLabel="กรุณาเลือกคำตอบ" />
      </QuestionnaireItem>
      <QuestionnaireItem name="comment">
        <QuestionnaireTitle>ความคิดเห็นเพิ่มเติม</QuestionnaireTitle>
        <QuestionnaireInput aria-label="ความคิดเห็น" />
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnairePrevious>ย้อนกลับ</QuestionnairePrevious>
        <QuestionnaireSkip>ข้าม</QuestionnaireSkip>
        <QuestionnaireNext>ถัดไป</QuestionnaireNext>
        <QuestionnaireSubmit loading={false} loadingLabel="กำลังส่ง">
          ส่ง
        </QuestionnaireSubmit>
      </QuestionnaireActions>
    </Questionnaire>
  )
}

/** A single question with a step and a total, for the progress stories. */
function ProgressCase({
  testId,
  children,
}: {
  testId: string
  children: React.ReactNode
}) {
  return (
    <Questionnaire data-testid={testId} aria-label={testId}>
      {children}
      <QuestionnaireItem name="first">
        <QuestionnaireTitle>First</QuestionnaireTitle>
        <QuestionnaireInput aria-label="First" />
      </QuestionnaireItem>
      <QuestionnaireItem name="second">
        <QuestionnaireTitle>Second</QuestionnaireTitle>
        <QuestionnaireInput aria-label="Second" />
      </QuestionnaireItem>
    </Questionnaire>
  )
}

/**
 * The defaults are the primitive's own texts; `progressLabel` names the bar,
 * `stepLabel` gives its text and `aria-valuetext`, and the caller's
 * `aria-label`, `aria-valuetext`, `children` and `render` win.
 */
export const ProgressLabels: Story = {
  render: () => (
    <div className="grid w-72 gap-4">
      <ProgressCase testId="none">
        <QuestionnaireProgress />
      </ProgressCase>
      <ProgressCase testId="same">
        <QuestionnaireProgress
          stepLabel={(step, total) => `Question ${step} of ${total}`}
        />
      </ProgressCase>
      <ProgressCase testId="labels">
        <QuestionnaireProgress
          progressLabel="Survey progress"
          stepLabel={(step, total) => `${step}/${total}`}
        />
      </ProgressCase>
      <ProgressCase testId="caller">
        <QuestionnaireProgress
          progressLabel="Survey progress"
          stepLabel={(step, total) => `${step}/${total}`}
          aria-label="Own name"
          aria-valuetext="Own value"
        >
          Own text
        </QuestionnaireProgress>
      </ProgressCase>
      <ProgressCase testId="render">
        <QuestionnaireProgress
          stepLabel={(step, total) => `${step}/${total}`}
          render={(props, state) => (
            <span {...props}>
              Rendered {state.current} of {state.total}
            </span>
          )}
        />
      </ProgressCase>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const progress = (id: string) =>
      within(canvas.getByTestId(id)).getByRole("progressbar")
    const attributes = (element: HTMLElement) =>
      [...element.attributes].map(({ name, value }) => `${name}=${value}`)

    const none = progress("none")
    await expect(none).toHaveAccessibleName("Questionnaire progress")
    await expect(none).toHaveAttribute("aria-valuetext", "Question 1 of 2")
    await expect(none).toHaveTextContent("Question 1 of 2")
    // Passing upstream's text through `stepLabel` changes nothing.
    await expect(attributes(progress("same"))).toEqual(attributes(none))
    await expect(progress("same").innerHTML).toBe(none.innerHTML)

    const labels = progress("labels")
    await expect(labels).toHaveAccessibleName("Survey progress")
    await expect(labels).toHaveAttribute("aria-valuetext", "1/2")
    await expect(labels).toHaveTextContent(/^1\/2$/)
    await expect(labels).toHaveAttribute("aria-valuenow", "1")

    const caller = progress("caller")
    await expect(caller).toHaveAccessibleName("Own name")
    await expect(caller).toHaveAttribute("aria-valuetext", "Own value")
    await expect(caller).toHaveTextContent(/^Own text$/)

    // With the caller's `render`, the render's text stays and `stepLabel`
    // is not applied; the value text is the primitive's.
    const rendered = progress("render")
    await expect(rendered.tagName).toBe("SPAN")
    await expect(rendered).toHaveTextContent(/^Rendered 1 of 2$/)
    await expect(rendered).toHaveAttribute("aria-valuetext", "Question 1 of 2")

    // The step label follows the questionnaire.
    const form = canvas.getByTestId("labels")
    await userEvent.type(within(form).getByRole("textbox"), "a{Enter}")
    await expect(labels).toHaveAttribute("aria-valuetext", "2/2")
    await expect(labels).toHaveTextContent(/^2\/2$/)
  }),
}

/**
 * `errorLabel` is the text when there are no `children`, which win; without
 * either the primitive's own texts stay.
 */
export const ErrorLabel: Story = {
  render: () => (
    <Questionnaire aria-label="Errors" className="w-72">
      {(
        [
          ["label", { errorLabel: "Pick one." }, true],
          ["children", { errorLabel: "Pick one.", children: "Own text" }, true],
          ["required", {}, true],
          ["optional", {}, false],
        ] as const
      ).map(([id, props, required]) => (
        <QuestionnaireItem key={id} name={id} required={required} invalid>
          <QuestionnaireTitle>{id}</QuestionnaireTitle>
          <QuestionnaireChoices>
            <QuestionnaireChoice value="yes">Yes</QuestionnaireChoice>
          </QuestionnaireChoices>
          <QuestionnaireError data-testid={id} {...props} />
        </QuestionnaireItem>
      ))}
    </Questionnaire>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const error = (id: string) => canvas.getByTestId(id)
    await expect(error("label")).toHaveTextContent(/^Pick one\.$/)
    await expect(error("children")).toHaveTextContent(/^Own text$/)
    await expect(error("required")).toHaveTextContent(
      /^Choose an answer to continue\.$/
    )
    await expect(error("optional")).toHaveTextContent(
      /^Choose an answer or skip this question\.$/
    )
  }),
}

// The exported types describe the `items` prop.
const planChoices: readonly QuestionnaireChoiceDefinition[] = [
  { value: "team" },
  { value: "enterprise", disabled: true },
]
const planItems: readonly QuestionnaireItemDefinition[] = [
  { name: "plan", required: true, choices: planChoices },
]

const submitted = fn()

/**
 * A last (or, with `first`, a first of two) optional question and a Submit,
 * with `skip` a Skip too.
 */
function SubmitCase({
  testId,
  first = false,
  skip = false,
  ...props
}: React.ComponentProps<typeof QuestionnaireSubmit> & {
  testId: string
  first?: boolean
  skip?: boolean
}) {
  return (
    <Questionnaire
      data-testid={testId}
      aria-label={testId}
      defaultItem={first ? "first" : "plan"}
      onSubmit={(event) => {
        event.preventDefault()
        submitted(testId)
      }}
    >
      {first && (
        <QuestionnaireItem name="first">
          <QuestionnaireTitle>First</QuestionnaireTitle>
          <QuestionnaireInput aria-label="First" />
        </QuestionnaireItem>
      )}
      <QuestionnaireItem name="plan">
        <QuestionnaireTitle>Plan</QuestionnaireTitle>
        {/* Answered, so that the form submits. */}
        <QuestionnaireInput aria-label="Plan" defaultValue="Team" />
      </QuestionnaireItem>
      <QuestionnaireActions>
        {skip && <QuestionnaireSkip />}
        <QuestionnaireSubmit {...props} />
      </QuestionnaireActions>
    </Questionnaire>
  )
}

/**
 * In every style: without `loading`, Submit is upstream's element with
 * upstream's classes; with `loading` (even `false`), the primitive renders our
 * Button, with the same box, `data-slot`, `data-size`, `data-variant`, type and
 * visibility, and the loading state on top.
 */
export const SubmitLoadingInEveryStyle: Story = {
  beforeEach: () => submitted.mockClear(),
  render: () => (
    <div className="grid w-72 gap-4">
      <UpstreamQuestionnaire data-testid="replica" items={planItems}>
        <UpstreamQuestionnaireItem name="plan">
          <UpstreamQuestionnaireTitle>Plan</UpstreamQuestionnaireTitle>
          <UpstreamQuestionnaireInput aria-label="Plan" />
        </UpstreamQuestionnaireItem>
        <UpstreamQuestionnaireActions>
          <UpstreamQuestionnaireSubmit />
          <UpstreamQuestionnaireSubmit size="sm" variant="secondary" />
        </UpstreamQuestionnaireActions>
      </UpstreamQuestionnaire>
      {/* The computed value of the caller's class. */}
      <div data-testid="replica-start" className="grid">
        <span data-slot="questionnaire-submit" className="justify-self-start" />
      </div>
      <SubmitCase testId="bare" />
      <SubmitCase testId="false" loading={false} />
      <SubmitCase testId="true" loading loadingLabel="Sending" />
      <SubmitCase testId="bare-sm" size="sm" variant="secondary" />
      <SubmitCase
        testId="false-sm"
        size="sm"
        variant="secondary"
        loading={false}
      />
      <SubmitCase testId="bare-caller" className="h-12 justify-self-start" />
      <SubmitCase
        testId="false-caller"
        className="h-12 justify-self-start"
        loading={false}
      />
      <SubmitCase testId="bare-first" first />
      <SubmitCase testId="false-first" first loading={false} />
      <SubmitCase
        testId="true-render"
        loading
        render={<button data-own="yes" />}
      />
      {[undefined, true].map((loading) => (
        <SubmitCase
          key={String(loading)}
          testId={loading ? "true-fn" : "bare-fn"}
          loading={loading}
          render={(props, state) => (
            <button
              {...props}
              data-state-visible={String(state.visible)}
              data-state-shortcut={String(state.shortcut)}
              data-state-status={String(state.status)}
              data-state-disabled={String(state.disabled)}
            />
          )}
        />
      ))}
      <SubmitCase testId="true-skip" loading skip />
    </div>
  ),
  play: async ({ canvas }) => {
    const form = (id: string) => canvas.getByTestId(id)
    const submitOf = (id: string) =>
      form(id).querySelector<HTMLElement>("[data-slot=questionnaire-submit]")!
    const classes = (id: string) => [...submitOf(id).classList]
    const box = (id: string) => {
      const { width, height } = submitOf(id).getBoundingClientRect()
      return [width, height].map(Math.round)
    }
    const [replica, replicaSm] = form("replica").querySelectorAll<HTMLElement>(
      "[data-slot=questionnaire-submit]"
    )
    // Our Button's wrapper and live region.
    const label = (id: string) =>
      form(id).querySelector("[data-slot=button-label]")
    const region = (id: string) => form(id).querySelector("[aria-live]")

    // Without `loading`: upstream's classes, and none of Button's parts.
    await expect(classes("bare")).toEqual([...replica!.classList])
    await expect(classes("bare-sm")).toEqual([...replicaSm!.classList])
    await expect(label("bare")).toBeNull()
    await expect(region("bare")).toBeNull()

    // With `loading={false}`: Button's parts, upstream's classes and more.
    await expect(label("false")).not.toBeNull()
    await expect(region("false")).toHaveTextContent(/^$/)
    for (const [ours, theirs] of [
      ["false", "bare"],
      ["false-sm", "bare-sm"],
      ["false-caller", "bare-caller"],
    ] as const) {
      await expect(classes(ours)).toEqual(
        expect.arrayContaining(classes(theirs))
      )
      await expect(box(ours)).toEqual(box(theirs))
      for (const name of ["data-slot", "data-size", "data-variant", "type"]) {
        await expect(submitOf(ours).getAttribute(name)).toBe(
          submitOf(theirs).getAttribute(name)
        )
      }
    }
    await expect(submitOf("false-sm")).toHaveAttribute("data-size", "sm")
    await expect(submitOf("false-sm")).toHaveAttribute(
      "data-variant",
      "secondary"
    )
    await expect(submitOf("false")).toHaveAttribute("type", "submit")

    // The caller's classes win on both paths.
    const placed = (id: string) => getComputedStyle(submitOf(id)).justifySelf
    for (const id of ["bare-caller", "false-caller"]) {
      await expect(getComputedStyle(submitOf(id)).height).toBe("48px")
      await expect(placed(id)).toBe(placed("replica-start"))
    }
    await expect(getComputedStyle(submitOf("false")).height).not.toBe("48px")
    await expect(placed("false")).not.toBe(placed("replica-start"))

    // Not the last question: hidden the same way on both paths.
    for (const id of ["bare-first", "false-first"]) {
      const submit = submitOf(id)
      await expect(submit).not.toBeVisible()
      await expect(submit).toHaveAttribute("hidden")
      await expect(submit).toHaveAttribute("inert")
      await expect(submit).toHaveAttribute("aria-hidden", "true")
      await expect(submit).toHaveAttribute("tabindex", "-1")
    }
    await expect(submitOf("false")).toBeVisible()
    await expect(submitOf("false")).not.toHaveAttribute("aria-hidden")

    // Loading: busy, focusable, announced, and a click does not submit.
    const loading = submitOf("true")
    await expect(loading).toHaveAttribute("aria-busy", "true")
    await expect(loading).toHaveAttribute("aria-disabled", "true")
    await expect(loading).toHaveAttribute("data-loading")
    await expect(region("true")).toHaveTextContent(/^Sending$/)
    loading.focus()
    await expect(loading).toHaveFocus()
    // Button blocks the pointer while loading, so press it in other ways.
    loading.click()
    await userEvent.keyboard(" ")
    await userEvent.keyboard("{Enter}")
    await expect(submitted).not.toHaveBeenCalled()
    // The same presses on `loading={false}` submit, and a click on the bare
    // path does.
    const idle = submitOf("false")
    idle.click()
    idle.focus()
    await userEvent.keyboard(" ")
    await userEvent.keyboard("{Enter}")
    await userEvent.click(submitOf("bare"))
    await expect(submitted.mock.calls).toEqual([
      ["false"],
      ["false"],
      ["false"],
      ["bare"],
    ])
    // The primitive's own Enter shortcut on an answer submits the form
    // without the button, also while loading (README says so).
    within(form("true")).getByRole("textbox").focus()
    await userEvent.keyboard("{Enter}")
    await expect(submitted).toHaveBeenLastCalledWith("true")

    // The caller's `render` goes to Button and keeps the loading state.
    const own = submitOf("true-render")
    await expect(own).toHaveAttribute("data-own", "yes")
    await expect(own).toHaveAttribute("aria-busy", "true")
    await expect(submitOf("true")).not.toHaveAttribute("data-own")

    // A function `render` gets the primitive's state on both paths; while
    // loading, `disabled` is true.
    const stateOf = (id: string) =>
      ["visible", "shortcut", "status", "disabled"].map((name) =>
        submitOf(id).getAttribute(`data-state-${name}`)
      )
    await expect(stateOf("bare-fn")).toEqual([
      "true",
      "Enter",
      "answered",
      "false",
    ])
    await expect(stateOf("true-fn")).toEqual([
      "true",
      "Enter",
      "answered",
      "true",
    ])
    await expect(submitOf("true-fn")).toHaveAttribute("aria-busy", "true")

    // While loading, Ctrl+Enter in the form and Skip on an optional last
    // question still submit (README says so). Ctrl+Enter on the busy button
    // itself does not: Button stops its keys while it is disabled.
    submitted.mockClear()
    loading.focus()
    await userEvent.keyboard("{Control>}{Enter}{/Control}")
    await expect(submitted).not.toHaveBeenCalled()
    submitOf("false").focus()
    await userEvent.keyboard("{Control>}{Enter}{/Control}")
    await expect(submitted.mock.calls).toEqual([["false"]])
    within(form("true")).getByRole("textbox").focus()
    await userEvent.keyboard("{Control>}{Enter}{/Control}")
    await expect(submitted.mock.calls).toEqual([["false"], ["true"]])
    await userEvent.click(
      within(form("true-skip")).getByRole("button", { name: "Skip" })
    )
    await waitFor(() => expect(submitted).toHaveBeenLastCalledWith("true-skip"))
  },
}

/**
 * In every style: `outline` is the card's border, radius and padding, `sm` is
 * one step under the root's gap and the `sm` card's padding, no prop is
 * upstream's, and the caller's classes win.
 */
export const QuestionnaireSpacingInEveryStyle: Story = {
  render: () => (
    <div className="grid w-72 gap-2">
      <Card data-testid="card">card</Card>
      <Card data-testid="card-sm" size="sm">
        card sm
      </Card>
      {(
        [
          ["replica", UpstreamQuestionnaire, {}],
          ["bare", Questionnaire, {}],
          ["plain", Questionnaire, { appearance: "plain", spacing: "default" }],
          ["sm", Questionnaire, { spacing: "sm" }],
          ["outline", Questionnaire, { appearance: "outline" }],
          [
            "outline-sm",
            Questionnaire,
            { appearance: "outline", spacing: "sm" },
          ],
          [
            "caller",
            Questionnaire,
            {
              appearance: "outline",
              spacing: "sm",
              className: "gap-8 rounded-none border-0 p-0",
            },
          ],
        ] as const
      ).map(([id, Root, props]) => (
        <Root key={id} data-testid={id} aria-label={id} {...props}>
          <QuestionnaireProgress />
          <QuestionnaireItem name="answer">
            <QuestionnaireTitle>{id}</QuestionnaireTitle>
            <QuestionnaireInput aria-label={id} />
          </QuestionnaireItem>
        </Root>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const look = (id: string) => {
      const style = getComputedStyle(canvas.getByTestId(id))
      return {
        gap: style.rowGap,
        padding: style.padding,
        border: style.borderTopWidth,
        radius: style.borderTopLeftRadius,
      }
    }
    const card = getComputedStyle(canvas.getByTestId("card"))
    const small = getComputedStyle(canvas.getByTestId("card-sm"))
    const replica = look("replica")
    // Upstream's gap per style, and one step under it.
    const [gap, down] = {
      nova: ["16px", "12px"],
      vega: ["24px", "16px"],
      maia: ["24px", "16px"],
      lyra: ["16px", "12px"],
      mira: ["16px", "12px"],
      luma: ["24px", "16px"],
      sera: ["24px", "16px"],
      rhea: ["24px", "16px"],
    }[__ATHENE_STYLE__]
    await expect(replica.gap).toBe(gap)
    await expect(look("bare")).toEqual(replica)
    await expect(look("plain")).toEqual(replica)
    await expect(look("sm")).toEqual({ ...replica, gap: down })
    await expect(look("outline")).toEqual({
      gap,
      padding: card.paddingTop,
      border: "1px",
      radius: card.borderTopLeftRadius,
    })
    await expect(look("outline-sm")).toEqual({
      gap: down,
      padding: small.paddingTop,
      border: "1px",
      radius: card.borderTopLeftRadius,
    })
    await expect(small.paddingTop).not.toBe(card.paddingTop)
    await expect(look("caller")).toEqual({
      gap: "32px",
      padding: "0px",
      border: "0px",
      radius: "0px",
    })
    await expect(canvas.getByTestId("outline")).toHaveAttribute(
      "data-appearance",
      "outline"
    )
    for (const id of ["bare", "plain", "sm"]) {
      await expect(canvas.getByTestId(id)).not.toHaveAttribute(
        "data-appearance"
      )
    }
    await expect(canvas.getByTestId("sm")).not.toHaveAttribute("spacing")
    await expect(canvas.getByTestId("sm")).toHaveAttribute("data-spacing", "sm")
    await expect(canvas.getByTestId("bare")).not.toHaveAttribute("data-spacing")
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-80 gap-4">
      {(["plain", "outline"] as const).flatMap((appearance) =>
        (["default", "sm"] as const).map((spacing) => (
          <Questionnaire
            key={`${appearance}-${spacing}`}
            aria-label={`${appearance} ${spacing}`}
            appearance={appearance}
            spacing={spacing}
            shortcuts="letters"
          >
            <QuestionnaireProgress
              progressLabel="Progress"
              stepLabel={(step, total) => `${step} / ${total}`}
            />
            <QuestionnaireItem name="answer" required invalid>
              <QuestionnaireTitle>
                {appearance} {spacing}
              </QuestionnaireTitle>
              <QuestionnaireChoices>
                <QuestionnaireChoice value="yes" defaultChecked>
                  Yes
                </QuestionnaireChoice>
                <QuestionnaireChoice value="no">No</QuestionnaireChoice>
              </QuestionnaireChoices>
              <QuestionnaireError errorLabel="Pick an answer." />
            </QuestionnaireItem>
            <QuestionnaireActions>
              <QuestionnaireSubmit loading={spacing === "sm"} />
            </QuestionnaireActions>
          </Questionnaire>
        ))
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// Upstream's button, which upstream's questionnaire takes buttonVariants and
// its type from.
// upstream-replica: button buttonVariants Button
const upstreamButtonVariants = cva(
  "cn-button group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-all outline-none select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "cn-button-variant-default",
        outline: "cn-button-variant-outline",
        secondary: "cn-button-variant-secondary",
        ghost: "cn-button-variant-ghost",
        destructive: "cn-button-variant-destructive",
        link: "cn-button-variant-link",
      },
      size: {
        default: "cn-button-size-default",
        xs: "cn-button-size-xs",
        sm: "cn-button-size-sm",
        lg: "cn-button-size-lg",
        icon: "cn-button-size-icon",
        "icon-xs": "cn-button-size-icon-xs",
        "icon-sm": "cn-button-size-icon-sm",
        "icon-lg": "cn-button-size-icon-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function UpstreamButton({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof upstreamButtonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(upstreamButtonVariants({ variant, size, className }))}
      {...props}
    />
  )
}
// end upstream-replica

// upstream-replica: questionnaire Questionnaire QuestionnaireProgress QuestionnaireItem QuestionnaireTitle QuestionnaireDescription QuestionnaireChoices QuestionnaireChoice QuestionnaireChoiceDescription QuestionnaireInput QuestionnaireError QuestionnaireActions QuestionnairePrevious QuestionnaireSkip QuestionnaireNext QuestionnaireSubmit
function UpstreamQuestionnaire({
  className,
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Root>) {
  return (
    <QuestionnairePrimitive.Root
      data-slot="questionnaire"
      className={cn("cn-questionnaire flex w-full min-w-0 flex-col", className)}
      {...props}
    />
  )
}

function UpstreamQuestionnaireProgress({
  className,
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Progress>) {
  return (
    <QuestionnairePrimitive.Progress
      data-slot="questionnaire-progress"
      className={cn(
        "cn-questionnaire-progress min-h-[1lh] w-fit min-w-[14ch] font-medium text-muted-foreground tabular-nums",
        className
      )}
      {...props}
    />
  )
}

function UpstreamQuestionnaireItem({
  className,
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Item>) {
  return (
    <QuestionnairePrimitive.Item
      data-slot="questionnaire-item"
      className={cn(
        "cn-questionnaire-item min-w-0 border-0 p-0 outline-none",
        className
      )}
      {...props}
    />
  )
}

function UpstreamQuestionnaireTitle({
  className,
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Title>) {
  return (
    <QuestionnairePrimitive.Title
      data-slot="questionnaire-title"
      className={cn(
        "cn-questionnaire-title cn-font-heading text-pretty",
        className
      )}
      {...props}
    />
  )
}

function UpstreamQuestionnaireDescription({
  className,
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Description>) {
  return (
    <QuestionnairePrimitive.Description
      data-slot="questionnaire-description"
      className={cn(
        "cn-questionnaire-description text-pretty text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

function UpstreamQuestionnaireChoices({
  className,
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Choices>) {
  return (
    <QuestionnairePrimitive.Choices
      data-slot="questionnaire-choices"
      className={cn(
        "cn-questionnaire-choices group/questionnaire-choices grid min-w-0",
        className
      )}
      {...props}
    />
  )
}

function UpstreamQuestionnaireChoice({
  children,
  className,
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Choice>) {
  return (
    <QuestionnairePrimitive.Choice
      data-slot="questionnaire-choice"
      className={cn(
        "cn-questionnaire-choice group/questionnaire-choice relative flex min-h-11 cursor-pointer items-start text-start transition-colors outline-none select-none",
        "data-disabled:pointer-events-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <QuestionnairePrimitive.ChoiceInput
        data-slot="questionnaire-choice-input"
        className="cn-questionnaire-choice-input absolute inset-0 z-10 size-full cursor-pointer opacity-0"
      />
      <span
        aria-hidden="true"
        data-slot="questionnaire-choice-indicator"
        className="cn-questionnaire-choice-indicator pointer-events-none relative flex shrink-0 items-center justify-center border group-data-[type=radio]/questionnaire-choice:rounded-full"
      >
        <span
          data-slot="questionnaire-choice-indicator-dot"
          className="cn-questionnaire-choice-indicator-dot hidden rounded-full group-data-[type=checkbox]/questionnaire-choice:hidden group-data-checked/questionnaire-choice:block"
        />
        <IconPlaceholder
          data-slot="questionnaire-choice-indicator-check"
          className="cn-questionnaire-choice-indicator-check hidden group-data-[type=radio]/questionnaire-choice:hidden group-data-checked/questionnaire-choice:block"
          lucide="CheckIcon"
          tabler="IconCheck"
          hugeicons="Tick02Icon"
          phosphor="CheckIcon"
          remixicon="RiCheckLine"
        />
      </span>
      <QuestionnairePrimitive.ChoiceLabel
        data-slot="questionnaire-choice-label"
        className="cn-questionnaire-choice-label cn-questionnaire-choice-content flex min-w-0 flex-1 flex-col leading-snug"
      >
        {children}
      </QuestionnairePrimitive.ChoiceLabel>
      <QuestionnairePrimitive.ChoiceShortcut
        data-slot="questionnaire-choice-shortcut"
        className="cn-questionnaire-choice-shortcut cn-questionnaire-shortcut pointer-events-none ms-auto hidden shrink-0 group-data-[shortcut]/questionnaire-choice:inline-flex"
      />
    </QuestionnairePrimitive.Choice>
  )
}

function UpstreamQuestionnaireChoiceDescription({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="questionnaire-choice-description"
      className={cn("cn-questionnaire-choice-description", className)}
      {...props}
    />
  )
}

function UpstreamQuestionnaireInput({
  className,
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Input>) {
  return (
    <div
      data-slot="questionnaire-input-wrapper"
      className="cn-questionnaire-input-wrapper group/questionnaire-input relative min-w-0"
    >
      <QuestionnairePrimitive.Input
        data-slot="questionnaire-input"
        className={cn(
          "cn-questionnaire-input min-h-11 w-full min-w-0 transition-[color,box-shadow,background-color] outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0",
          "selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground",
          className
        )}
        {...props}
      />
    </div>
  )
}

function UpstreamQuestionnaireError({
  className,
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Error>) {
  return (
    <QuestionnairePrimitive.Error
      data-slot="questionnaire-error"
      className={cn("cn-questionnaire-error text-destructive", className)}
      {...props}
    />
  )
}

function UpstreamQuestionnaireActions({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="questionnaire-actions"
      className={cn(
        "cn-questionnaire-actions grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center",
        className
      )}
      {...props}
    />
  )
}

function UpstreamQuestionnairePrevious({
  children,
  className,
  size = "default",
  variant = "outline",
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Previous> &
  Pick<React.ComponentProps<typeof UpstreamButton>, "size" | "variant">) {
  return (
    <QuestionnairePrimitive.Previous
      data-slot="questionnaire-previous"
      data-size={size}
      data-variant={variant}
      className={cn(
        upstreamButtonVariants({ size, variant }),
        "cn-questionnaire-previous col-start-1 row-start-1 min-h-11 justify-self-start sm:min-h-0",
        className
      )}
      {...props}
    >
      {children ?? "Previous"}
    </QuestionnairePrimitive.Previous>
  )
}

function UpstreamQuestionnaireSkip({
  children,
  className,
  size = "default",
  variant = "outline",
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Skip> &
  Pick<React.ComponentProps<typeof UpstreamButton>, "size" | "variant">) {
  return (
    <QuestionnairePrimitive.Skip
      data-slot="questionnaire-skip"
      data-size={size}
      data-variant={variant}
      className={cn(
        upstreamButtonVariants({ size, variant }),
        "cn-questionnaire-skip col-start-2 row-start-1 min-h-11 justify-self-end sm:min-h-0",
        className
      )}
      {...props}
    >
      {children ?? "Skip"}
    </QuestionnairePrimitive.Skip>
  )
}

function UpstreamQuestionnaireNext({
  children,
  className,
  size = "default",
  variant = "default",
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Next> &
  Pick<React.ComponentProps<typeof UpstreamButton>, "size" | "variant">) {
  return (
    <QuestionnairePrimitive.Next
      data-slot="questionnaire-next"
      data-size={size}
      data-variant={variant}
      className={cn(
        upstreamButtonVariants({ size, variant }),
        "cn-questionnaire-next col-start-3 row-start-1 min-h-11 justify-self-end sm:min-h-0",
        className
      )}
      {...props}
    >
      {children ?? "Next"}
    </QuestionnairePrimitive.Next>
  )
}

function UpstreamQuestionnaireSubmit({
  children,
  className,
  size = "default",
  variant = "default",
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Submit> &
  Pick<React.ComponentProps<typeof UpstreamButton>, "size" | "variant">) {
  return (
    <QuestionnairePrimitive.Submit
      data-slot="questionnaire-submit"
      data-size={size}
      data-variant={variant}
      className={cn(
        upstreamButtonVariants({ size, variant }),
        "cn-questionnaire-submit col-start-3 row-start-1 min-h-11 justify-self-end sm:min-h-0",
        className
      )}
      {...props}
    >
      {children ?? "Submit"}
    </QuestionnairePrimitive.Submit>
  )
}
// end upstream-replica

const OURS = {
  Root: Questionnaire,
  Progress: QuestionnaireProgress,
  Item: QuestionnaireItem,
  Title: QuestionnaireTitle,
  Description: QuestionnaireDescription,
  Choices: QuestionnaireChoices,
  Choice: QuestionnaireChoice,
  ChoiceDescription: QuestionnaireChoiceDescription,
  Input: QuestionnaireInput,
  Error: QuestionnaireError,
  Actions: QuestionnaireActions,
  Previous: QuestionnairePrevious,
  Skip: QuestionnaireSkip,
  Next: QuestionnaireNext,
  Submit: QuestionnaireSubmit,
}
const THEIRS = {
  Root: UpstreamQuestionnaire,
  Progress: UpstreamQuestionnaireProgress,
  Item: UpstreamQuestionnaireItem,
  Title: UpstreamQuestionnaireTitle,
  Description: UpstreamQuestionnaireDescription,
  Choices: UpstreamQuestionnaireChoices,
  Choice: UpstreamQuestionnaireChoice,
  ChoiceDescription: UpstreamQuestionnaireChoiceDescription,
  Input: UpstreamQuestionnaireInput,
  Error: UpstreamQuestionnaireError,
  Actions: UpstreamQuestionnaireActions,
  Previous: UpstreamQuestionnairePrevious,
  Skip: UpstreamQuestionnaireSkip,
  Next: UpstreamQuestionnaireNext,
  Submit: UpstreamQuestionnaireSubmit,
}

/**
 * Three questions (one choice, several choices, text) with every part, opened
 * on `current`: the first shows its error and Next, the middle one Previous,
 * Skip and Next, the last one Previous, Skip and Submit.
 */
function Survey({
  parts,
  current,
}: {
  parts: typeof OURS | typeof THEIRS
  current: "single" | "multiple" | "text"
}) {
  return (
    // Unnamed, so that the six forms are not landmarks with the same name.
    <parts.Root defaultItem={current} shortcuts="letters">
      <parts.Progress />
      <parts.Item name="single" required invalid>
        <parts.Title>Pick one</parts.Title>
        <parts.Description>One answer.</parts.Description>
        <parts.Choices>
          <parts.Choice value="a">
            Alpha
            <parts.ChoiceDescription>The first.</parts.ChoiceDescription>
          </parts.Choice>
          <parts.Choice value="b">Beta</parts.Choice>
          <parts.Choice value="c" disabled>
            Gamma
          </parts.Choice>
        </parts.Choices>
        <parts.Error />
      </parts.Item>
      <parts.Item name="multiple" multiple>
        <parts.Title>Pick any</parts.Title>
        <parts.Choices>
          <parts.Choice value="x" defaultChecked>
            Xray
          </parts.Choice>
          <parts.Choice value="y">Yankee</parts.Choice>
        </parts.Choices>
        <parts.Error>Own error</parts.Error>
      </parts.Item>
      <parts.Item name="text">
        <parts.Title>Say more</parts.Title>
        <parts.Input aria-label="More" defaultValue="Some text" />
      </parts.Item>
      <parts.Actions>
        <parts.Previous />
        <parts.Skip variant="ghost" />
        <parts.Next size="lg" />
        <parts.Submit size="sm" variant="secondary">
          Send
        </parts.Submit>
      </parts.Actions>
    </parts.Root>
  )
}

/**
 * Upstream's props only: one choice, several choices, text, the error and the
 * four buttons, with the same look and the same attributes.
 */
export const QuestionnaireMatchesUpstream: Story = {
  render: () => (
    <div className="flex items-start gap-4">
      {[OURS, THEIRS].map((parts, index) => (
        <div
          key={index}
          data-testid={index ? "theirs" : "ours"}
          className="grid w-80 gap-6"
        >
          {(["single", "multiple", "text"] as const).map((current) => (
            <Survey key={current} parts={parts} current={current} />
          ))}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    // Every part is on screen somewhere, so the snapshot compares it.
    const shown = within(ours)
    for (const name of [/Alpha/, "Beta", "Gamma"]) {
      await expect(
        shown
          .getByRole("radio", { name })
          .closest("[data-slot=questionnaire-choice]")
      ).toBeVisible()
    }
    await expect(shown.getByRole("checkbox", { name: "Xray" })).toBeChecked()
    await expect(shown.getByRole("textbox", { name: "More" })).toBeVisible()
    await expect(shown.getByRole("alert")).toHaveTextContent(
      "Choose an answer to continue."
    )
    await expect(shown.getAllByRole("progressbar")).toHaveLength(3)
    await expect(shown.getAllByRole("button", { name: "Next" })).toHaveLength(2)
    await expect(
      shown.getAllByRole("button", { name: "Previous" })
    ).toHaveLength(2)
    await expect(shown.getAllByRole("button", { name: "Skip" })).toHaveLength(2)
    await expect(shown.getAllByRole("button", { name: "Send" })).toHaveLength(1)
    await expect(
      ours.querySelectorAll("[data-slot=questionnaire-choice-shortcut]")
    ).toHaveLength(15)

    // The browser places a part with no box (inside a hidden question) at the
    // page's corner, which is a different offset from each copy, so only
    // parts with a box compare their place; their styles all compare.
    const placed = (root: HTMLElement): Snapshot =>
      snapshot(root).map((part) =>
        part.box[2] === 0 && part.box[3] === 0 ? { ...part, box: [] } : part
      )
    await waitFor(() => expectSameSnapshot(placed(ours), placed(theirs)))
    // A snapshot does not see attributes, so compare them too.
    const masked = ["id", "for", "aria-describedby", "aria-labelledby"]
    const attributes = (root: HTMLElement) =>
      [...root.querySelectorAll("*")].map((part) =>
        [...part.attributes]
          .map(({ name, value }) =>
            masked.includes(name) ? name : `${name}=${value}`
          )
          .join(" ")
      )
    await expect(attributes(ours)).toEqual(attributes(theirs))
  },
}
