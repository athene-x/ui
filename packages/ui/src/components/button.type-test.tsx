// Compile-time checks only, run by `pnpm typecheck`. Each expect-error
// directive fails the build if it goes unused, so each proves the rule holds.
import { Button } from "@athene-x/ui/components/button"

export const typeChecks = [
  <Button key="text">Save</Button>,
  <Button key="sm" size="sm">
    Save
  </Button>,
  <Button key="label" size="icon" aria-label="Save" />,
  <Button key="labelledby" size="icon-sm" aria-labelledby="save-label" />,
  // Upstream's className takes Base UI's state function too; we keep its type.
  <Button key="fn-class" className={() => "w-full"}>
    Save
  </Button>,
  <Button
    key="ours"
    variant="brand"
    startIcon={<svg />}
    endIcon={<svg />}
    loading={false}
    loadingLabel="Saving"
  >
    Save
  </Button>,

  // @ts-expect-error variants are a closed set
  <Button key="unknown-variant" variant="primary">
    Save
  </Button>,
  // @ts-expect-error loading is a boolean
  <Button key="loading-string" loading="true">
    Save
  </Button>,
]
