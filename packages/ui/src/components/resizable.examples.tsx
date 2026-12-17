import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@athene-x/ui/components/resizable"

// `appearance="outline"`: the group in the border and radius of an outline
// item. `resizeLabel` names the handle for screen readers.
export function Outline() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-2">
      <p className="text-sm text-muted-foreground">Outline</p>
      <ResizablePanelGroup
        appearance="outline"
        orientation="horizontal"
        className="min-h-[200px]"
      >
        <ResizablePanel defaultSize="30%" minSize="20%">
          <div className="flex h-full items-center justify-center p-6">
            <span className="font-semibold">Contacts</span>
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle resizeLabel="Resize contacts" />
        <ResizablePanel defaultSize="70%" minSize="20%">
          <div className="flex h-full items-center justify-center p-6">
            <span className="font-semibold">Contact details</span>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
