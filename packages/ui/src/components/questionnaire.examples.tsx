import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@athene-x/ui/components/questionnaire"

const items = [
  {
    choices: [
      { value: "inspect" },
      { value: "implement" },
      { value: "review" },
    ],
    name: "task",
    required: true,
  },
  {
    choices: [{ value: "week" }, { value: "cycle" }, { value: "later" }],
    name: "timing",
    required: true,
  },
] as const

function Questions() {
  return (
    <>
      <QuestionnaireItem name="task" required>
        <QuestionnaireTitle>What should the agent do next?</QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="inspect">
            Inspect the codebase
          </QuestionnaireChoice>
          <QuestionnaireChoice value="implement">
            Implement the change
          </QuestionnaireChoice>
          <QuestionnaireChoice value="review">
            Review the result
          </QuestionnaireChoice>
        </QuestionnaireChoices>
      </QuestionnaireItem>
      <QuestionnaireItem name="timing" required>
        <QuestionnaireTitle>When should it be done?</QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="week">This week</QuestionnaireChoice>
          <QuestionnaireChoice value="cycle">This cycle</QuestionnaireChoice>
          <QuestionnaireChoice value="later">Later</QuestionnaireChoice>
        </QuestionnaireChoices>
      </QuestionnaireItem>
    </>
  )
}

function Navigation({ loading }: { loading?: boolean }) {
  return (
    <QuestionnaireActions className="w-full">
      <QuestionnairePrevious />
      <QuestionnaireNext>Next</QuestionnaireNext>
      <QuestionnaireSubmit loading={loading} loadingLabel="Saving answers">
        Save answers
      </QuestionnaireSubmit>
    </QuestionnaireActions>
  )
}

// `appearance="outline"`: the questionnaire framed as a card, with
// `stepLabel` writing the progress in its own words.
export function Outline() {
  return (
    <Questionnaire
      appearance="outline"
      className="mx-auto w-full max-w-lg"
      defaultItem="task"
      items={items}
      shortcuts="letters"
      onSubmit={(event) => event.preventDefault()}
    >
      <QuestionnaireProgress
        stepLabel={(step, total) => `Step ${step} / ${total}`}
      />
      <Questions />
      <Navigation />
    </Questionnaire>
  )
}

// `spacing="sm"`: tighter gaps and padding, beside the default.
export function Compact() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      {(["default", "sm"] as const).map((spacing) => (
        <div key={spacing} className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">
            {spacing === "sm" ? "Compact" : "Default"}
          </p>
          <Questionnaire
            appearance="outline"
            spacing={spacing}
            aria-label={`${spacing === "sm" ? "Compact" : "Default"} questionnaire`}
            defaultItem="task"
            items={items}
            onSubmit={(event) => event.preventDefault()}
          >
            <QuestionnaireProgress />
            <Questions />
            <Navigation />
          </Questionnaire>
        </div>
      ))}
    </div>
  )
}

// `loading` on QuestionnaireSubmit: the last question while the answers are
// being saved.
export function SubmitLoading() {
  return (
    <Questionnaire
      appearance="outline"
      className="mx-auto w-full max-w-lg"
      defaultItem="timing"
      items={items}
      onSubmit={(event) => event.preventDefault()}
    >
      <QuestionnaireProgress />
      <Questions />
      <Navigation loading />
    </Questionnaire>
  )
}
