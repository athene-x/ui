import { Spinner } from "@athene-x/ui/components/spinner"

export default function Loading() {
  // Spinner no longer prints its label; the text beside it does, and the
  // output element announces it.
  return (
    <output className="flex items-center gap-2 text-muted-foreground">
      <Spinner decorative />
      Loading
    </output>
  )
}
