import { Skeleton } from "@athene-x/ui/components/skeleton"

export default function Loading() {
  return (
    <div className="flex flex-col gap-6">
      <output className="sr-only">Loading customers</output>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Skeleton variant="text" className="h-8 w-32" />
          <Skeleton variant="text" className="h-5 w-56" />
        </div>
        <Skeleton className="h-9 w-36" />
      </div>
      <Skeleton className="h-9 w-full max-w-xs" />
      <Skeleton className="h-80 w-full" />
    </div>
  )
}
