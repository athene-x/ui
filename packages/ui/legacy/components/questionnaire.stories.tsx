import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, userEvent, within } from "storybook/test"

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
} from "@athene-x/ui/components/questionnaire"

const meta = {
  title: "Components/Questionnaire",
  component: Questionnaire,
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
  play: async ({ canvas }) => {
    const form = canvas.getByRole("form", { name: "Support survey" })
    const progress = within(form).getByRole("progressbar")
    await expect(progress).toHaveAttribute("aria-valuetext", "Step 1 of 3")
    await expect(getComputedStyle(form).paddingLeft).toBe("24px")
    const next = within(form).getByRole("button", { name: "Next" })
    await expect(getComputedStyle(next).height).toBe("36px")
    await expect(
      within(form).getByRole("radio", { name: "Exports" })
    ).toBeDisabled()
    await userEvent.click(next)
    await expect(within(form).getByRole("alert")).toHaveTextContent(
      "Select a topic"
    )
    await userEvent.click(within(form).getByText("Billing"))
    await expect(
      within(form).getByRole("radio", { name: /Billing/ })
    ).toBeChecked()
    await userEvent.click(next)
    await expect(progress).toHaveAttribute("aria-valuetext", "Step 2 of 3")
    const reference = within(form).getByRole("textbox", {
      name: "Reference number",
    })
    await expect(getComputedStyle(reference).height).toBe("36px")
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
  },
}

function documentTheme(theme: "bold" | "soft" | "editorial") {
  return () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = theme
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  }
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => (
    <Questionnaire aria-label="แบบสอบถาม" size="sm" className="w-48">
      <QuestionnaireProgress
        progressLabel="ความคืบหน้า"
        stepLabel={(current, total) => `ข้อ ${current} จาก ${total}`}
      />
      <QuestionnaireItem name="helpful">
        <QuestionnaireTitle>คำตอบนี้มีประโยชน์หรือไม่</QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="yes">ใช่</QuestionnaireChoice>
          <QuestionnaireChoice value="no">ไม่ใช่</QuestionnaireChoice>
        </QuestionnaireChoices>
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnaireSubmit size="sm" submitLabel="ส่งคำตอบ" />
      </QuestionnaireActions>
    </Questionnaire>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByRole("form", { name: "แบบสอบถาม" })
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(form).paddingLeft).toBe("16px")
    await expect(getComputedStyle(form).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--surface-border-width").trim()
    )
    await expect(
      canvas.getByRole("progressbar", { name: "ความคืบหน้า" })
    ).toHaveTextContent("ข้อ 1 จาก 1")
    const yes = canvas.getByRole("radio", { name: "ใช่" })
    yes.focus()
    await userEvent.keyboard(" ")
    await expect(yes).toBeChecked()
    await expect(
      getComputedStyle(canvas.getByRole("button", { name: "ส่งคำตอบ" })).height
    ).toBe("32px")
  },
}
export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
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
  play: async ({ canvas, canvasElement }) => {
    const shortcuts = [
      ...canvasElement.querySelectorAll(
        "[data-slot=questionnaire-choice-shortcut]"
      ),
    ]
    await expect(shortcuts.map((key) => key.textContent)).toEqual(["A", "B"])
    await expect(shortcuts[0]).toHaveAttribute("aria-hidden", "true")
    await expect(getComputedStyle(shortcuts[0]!).display).toBe("block")

    const high = canvas.getByRole("radio", { name: /High/ })
    canvas.getByRole("radio", { name: /Low/ }).focus()
    await userEvent.keyboard("b")
    await expect(high).toBeChecked()
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("textbox", { name: "Note" })).toBeVisible()
  },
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
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Current: plan")).toBeInTheDocument()
    await expect(canvas.queryByRole("button", { name: "Previous" })).toBeNull()
    await userEvent.click(canvas.getByText("Team"))
    await userEvent.click(canvas.getByRole("button", { name: "Next" }))
    await expect(canvas.getByText("Current: seats")).toBeInTheDocument()
    await expect(
      canvas.getByRole("spinbutton", { name: "Seats" })
    ).toBeVisible()
    await expect(canvas.queryByRole("button", { name: "Next" })).toBeNull()
    await expect(
      canvas.getByRole("button", { name: "Submit" })
    ).toBeInTheDocument()
  },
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
  play: async ({ canvas }) => {
    const slack = canvas.getByRole("checkbox", { name: "Slack" })
    const group = canvas.getByRole("group", { name: /Which tools/ })
    await expect(group).toHaveAccessibleDescription(/Pick all that apply/)

    await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
    const error = canvas.getByRole("alert")
    await expect(error).toHaveTextContent("Check your answer to continue.")
    const choice = slack.closest("[data-slot=questionnaire-choice]")!
    await expect(choice).toHaveAttribute("data-invalid")

    await userEvent.click(canvas.getByText("Slack"))
    await userEvent.click(canvas.getByText("LINE"))
    await expect(slack).toBeChecked()
    await expect(canvas.getByRole("checkbox", { name: "LINE" })).toBeChecked()
    const indicator = choice.querySelector(
      "[data-slot=questionnaire-choice-indicator]"
    )!
    await expect(indicator.getBoundingClientRect().width).toBe(16)
    await expect(getComputedStyle(indicator).borderRadius).not.toBe("9999px")
  },
}

export const LongContentNarrow: Story = {
  render: () => (
    <Questionnaire aria-label="Narrow" size="sm" className="w-56">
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
        <QuestionnaireSkip skipLabel="Skip this question for now" />
        <QuestionnaireNext nextLabel="Continue to the next question" />
      </QuestionnaireActions>
    </Questionnaire>
  ),
  play: async ({ canvas }) => {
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
  },
}

export const Translated: Story = {
  render: () => (
    <Questionnaire aria-label="แบบสำรวจ" className="w-80">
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
        <QuestionnairePrevious previousLabel="ย้อนกลับ" />
        <QuestionnaireSkip skipLabel="ข้าม" />
        <QuestionnaireNext nextLabel="ถัดไป" />
        <QuestionnaireSubmit submitLabel="ส่ง" loadingLabel="กำลังส่ง" />
      </QuestionnaireActions>
    </Questionnaire>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("progressbar", { name: "ความคืบหน้า" })
    ).toHaveAttribute("aria-valuetext", "ข้อ 1 จาก 2")
    await userEvent.click(canvas.getByRole("button", { name: "ถัดไป" }))
    await expect(canvas.getByRole("alert")).toHaveTextContent("กรุณาเลือกคำตอบ")
    await userEvent.click(canvas.getByText("พอใจ"))
    await userEvent.click(canvas.getByRole("button", { name: "ถัดไป" }))
    await expect(canvas.getByRole("button", { name: "ย้อนกลับ" })).toBeVisible()
    await expect(canvas.getByRole("button", { name: "ข้าม" })).toBeVisible()
    await expect(canvas.getByRole("button", { name: "ส่ง" })).toBeVisible()
    await expect(canvas.queryByText(/Next|Previous|Skip|Submit/)).toBeNull()
  },
}
