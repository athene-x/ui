import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@athene-x/ui/components/alert"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

const Info = () => (
  <IconPlaceholder
    lucide="InfoIcon"
    tabler="IconInfoCircle"
    hugeicons="InformationCircleIcon"
    phosphor="InfoIcon"
    remixicon="RiInformationLine"
  />
)

// The colours we add: `brand`, `success` and `warning`.
export function Variants() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Alert variant="brand">
        <Info />
        <AlertTitle>New version available</AlertTitle>
        <AlertDescription>
          Reload the page to use the latest version.
        </AlertDescription>
      </Alert>
      <Alert variant="success">
        <Info />
        <AlertTitle>Backup complete</AlertTitle>
        <AlertDescription>
          All 1,204 files were saved at 02:00.
        </AlertDescription>
      </Alert>
      <Alert variant="warning">
        <Info />
        <AlertTitle>Certificate expires soon</AlertTitle>
        <AlertDescription>
          Renew it before the end of the month to avoid downtime.
        </AlertDescription>
      </Alert>
    </div>
  )
}

// `spacing="sm"`: less padding, the same text, beside the default.
export function Compact() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Alert>
        <Info />
        <AlertTitle>Default spacing</AlertTitle>
        <AlertDescription>
          The service pauses on Sunday at 01:00.
        </AlertDescription>
      </Alert>
      <Alert spacing="sm">
        <Info />
        <AlertTitle>Compact spacing</AlertTitle>
        <AlertDescription>
          The service pauses on Sunday at 01:00.
        </AlertDescription>
      </Alert>
    </div>
  )
}
