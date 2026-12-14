// Compile-time checks only, run by `pnpm typecheck`. Each expect-error
// directive fails the build if it goes unused, so each proves the rule holds.
import { DescriptionList } from "@athene-x/ui/components/description-list"

export const typeChecks = [
  <DescriptionList key="default" />,
  <DescriptionList key="vertical" orientation="vertical" columns={3} />,

  // @ts-expect-error columns only apply to a vertical list
  <DescriptionList key="horizontal-columns" columns={2} />,
  // @ts-expect-error columns only apply to a vertical list
  <DescriptionList key="explicit" orientation="horizontal" columns={2} />,
  // @ts-expect-error at most three columns
  <DescriptionList key="four" orientation="vertical" columns={4} />,
  // @ts-expect-error className is a plain string
  <DescriptionList key="fn-class" className={() => "w-full"} />,
]
