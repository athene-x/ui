"use client"

import { useState } from "react"

import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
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

export function ConversationFeedback() {
  const [submitted, setSubmitted] = useState(false)

  return (
    <section aria-labelledby="feedback-heading" className="grid max-w-md gap-3">
      <h2 id="feedback-heading" className="text-base font-semibold">
        Conversation feedback
      </h2>
      {submitted ? (
        <output className="text-sm text-muted-foreground">
          Thanks for your feedback.
        </output>
      ) : (
        <Questionnaire
          spacing="sm"
          aria-label="Conversation feedback form"
          onSubmit={(event) => {
            event.preventDefault()
            setSubmitted(true)
          }}
        >
          <QuestionnaireProgress />
          <QuestionnaireItem name="helpful" required>
            <QuestionnaireTitle>
              Did this answer your question?
            </QuestionnaireTitle>
            <QuestionnaireChoices>
              <QuestionnaireChoice value="yes">Yes</QuestionnaireChoice>
              <QuestionnaireChoice value="no">
                I still need help
              </QuestionnaireChoice>
            </QuestionnaireChoices>
            <QuestionnaireError errorLabel="Select an answer to continue." />
          </QuestionnaireItem>
          <QuestionnaireItem name="feedback">
            <QuestionnaireTitle>What could be clearer?</QuestionnaireTitle>
            <QuestionnaireDescription>
              You can skip this question.
            </QuestionnaireDescription>
            <QuestionnaireInput aria-label="Your feedback" maxLength={240} />
            <QuestionnaireError />
          </QuestionnaireItem>
          <QuestionnaireActions>
            <QuestionnairePrevious />
            <QuestionnaireSkip />
            <QuestionnaireNext />
            <QuestionnaireSubmit>Send feedback</QuestionnaireSubmit>
          </QuestionnaireActions>
        </Questionnaire>
      )}
    </section>
  )
}
