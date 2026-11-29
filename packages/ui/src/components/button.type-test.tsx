// Compile-time checks only, run by `pnpm typecheck`. Each expect-error
// directive fails the build if it goes unused, so each proves the rule holds.
import { Button } from "@workspace/ui/components/button"

export const typeChecks = [
  <Button key="text">Save</Button>,
  <Button key="sm" size="sm">
    Save
  </Button>,
  <Button key="label" size="icon" aria-label="Save" />,
  <Button key="labelledby" size="icon-sm" aria-labelledby="save-label" />,

  // @ts-expect-error icon-only button must be named
  <Button key="unnamed" size="icon" />,
  // @ts-expect-error icon-only button must be named
  <Button key="unnamed-lg" size="icon-lg" title="Save" />,

  // @ts-expect-error className is a plain string; state functions are not supported
  <Button key="fn-class" className={() => "w-full"}>
    Save
  </Button>,
]
