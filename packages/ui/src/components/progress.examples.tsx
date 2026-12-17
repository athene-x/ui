import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@athene-x/ui/components/progress"

// `variant`: the bar in our brand, success and warning colours.
export function Variants() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Progress value={40} variant="brand" locale="en">
        <ProgressLabel>Importing contacts</ProgressLabel>
        <ProgressValue />
      </Progress>
      <Progress value={100} variant="success" locale="en">
        <ProgressLabel>Backup complete</ProgressLabel>
        <ProgressValue />
      </Progress>
      <Progress value={85} variant="warning" locale="en">
        <ProgressLabel>Storage used</ProgressLabel>
        <ProgressValue />
      </Progress>
    </div>
  )
}

// `size="lg"`: a thicker track, beside the style's default.
export function Sizes() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Progress value={56} locale="en">
        <ProgressLabel>Default</ProgressLabel>
        <ProgressValue />
      </Progress>
      <Progress value={56} size="lg" locale="en">
        <ProgressLabel>Large</ProgressLabel>
        <ProgressValue />
      </Progress>
    </div>
  )
}
