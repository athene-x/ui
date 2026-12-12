// Compile-time checks only, run by `pnpm typecheck`. Each expect-error
// directive fails the build if it goes unused, so each proves the rule holds.
import { AlertDialogAction } from "@athene-x/ui/components/alert-dialog"

export const typeChecks = [
  // Upstream's onClick gets Base UI's event, with preventBaseUIHandler; ours
  // keeps that event and only lets the handler return a promise as well.
  <AlertDialogAction
    key="base-ui-event"
    onClick={(event) => {
      event.preventBaseUIHandler()
    }}
  >
    Delete
  </AlertDialogAction>,
  <AlertDialogAction key="async" onClick={async () => {}}>
    Delete
  </AlertDialogAction>,
  <AlertDialogAction key="any-promise" onClick={() => Promise.resolve(42)}>
    Delete
  </AlertDialogAction>,

  // @ts-expect-error onClick is a function
  <AlertDialogAction key="not-a-function" onClick="delete">
    Delete
  </AlertDialogAction>,
]
