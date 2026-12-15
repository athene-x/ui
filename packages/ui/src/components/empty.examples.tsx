import { Button } from "@athene-x/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@athene-x/ui/components/empty"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

const Folder = () => (
  <IconPlaceholder
    lucide="FolderIcon"
    tabler="IconFolder"
    hugeicons="Folder01Icon"
    phosphor="FolderIcon"
    remixicon="RiFolderLine"
  />
)

// `appearance="outline"`: the empty state inside a dashed border.
export function Outline() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-2">
      <p className="text-sm text-muted-foreground">Outline</p>
      <Empty appearance="outline">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Folder />
          </EmptyMedia>
          <EmptyTitle>No files yet</EmptyTitle>
          <EmptyDescription>Drop files here to upload them.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline">Choose files</Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}

// `spacing="sm"`: less padding, for a small panel such as a search result
// list.
export function Compact() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      <p className="text-sm text-muted-foreground">Compact</p>
      <Empty appearance="outline" spacing="sm">
        <EmptyHeader>
          <EmptyTitle>No matches</EmptyTitle>
          <EmptyDescription>Try a shorter search.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}
