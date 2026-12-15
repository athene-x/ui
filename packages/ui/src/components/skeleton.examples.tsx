import { Skeleton } from "@athene-x/ui/components/skeleton"

// `shape`: `circle`, `text` and `block` placeholders for a profile that is
// still loading.
export function Shapes() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <p className="text-sm text-muted-foreground">Circle, text and block</p>
      <div aria-busy="true" className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <Skeleton shape="circle" className="shrink-0" />
          <div className="flex w-full flex-col gap-2">
            <Skeleton shape="text" className="w-1/2" />
            <Skeleton shape="text" className="w-3/4" />
          </div>
        </div>
        <Skeleton shape="block" />
      </div>
    </div>
  )
}
