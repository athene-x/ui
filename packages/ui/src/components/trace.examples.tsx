import { CodeBlock, CodeBlockContent } from "@athene-x/ui/components/code-block"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@athene-x/ui/components/trace"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

const FileSearchGlyph = () => (
  <IconPlaceholder
    lucide="FileSearchIcon"
    tabler="IconFileSearch"
    hugeicons="FileSearchIcon"
    phosphor="FileSearchIcon"
    remixicon="RiFileSearchLine"
  />
)

const TerminalGlyph = () => (
  <IconPlaceholder
    lucide="TerminalIcon"
    tabler="IconTerminal"
    hugeicons="ComputerTerminal01Icon"
    phosphor="TerminalIcon"
    remixicon="RiTerminalBoxLine"
  />
)

const FileGlyph = () => (
  <IconPlaceholder
    lucide="FileTextIcon"
    tabler="IconFileText"
    hugeicons="File02Icon"
    phosphor="FileTextIcon"
    remixicon="RiFileTextLine"
  />
)

const SearchGlyph = () => (
  <IconPlaceholder
    lucide="SearchIcon"
    tabler="IconSearch"
    hugeicons="Search01Icon"
    phosphor="MagnifyingGlassIcon"
    remixicon="RiSearchLine"
  />
)

function Steps() {
  return (
    <>
      <TraceLine status="complete" completeLabel="Done">
        <TraceIcon>
          <FileSearchGlyph />
        </TraceIcon>
        <TraceTitle>Scanned 52 files</TraceTitle>
      </TraceLine>
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <TerminalGlyph />
            </TraceIcon>
            <TraceTitle>Ran node --version</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <CodeBlock size="sm">
            <CodeBlockContent wrap>v24.18.0</CodeBlockContent>
          </CodeBlock>
        </TraceCollapsibleContent>
      </TraceCollapsible>
      <TraceLine status="running" runningLabel="Searching">
        <TraceIcon>
          <SearchGlyph />
        </TraceIcon>
        <TraceTitle>Searching for cache keys</TraceTitle>
      </TraceLine>
    </>
  )
}

// Upstream's trace example is not vendored (it needs the `ai` package), so
// this shows the parts: rows with icons, a collapsible row and a row that is
// a link.
export function Default() {
  return (
    <Trace className="w-full max-w-md">
      <TraceLine status="running">
        <TraceIcon>
          <FileSearchGlyph />
        </TraceIcon>
        <TraceTitle>Scanning 52 files</TraceTitle>
      </TraceLine>
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <TerminalGlyph />
            </TraceIcon>
            <TraceTitle>Ran node --version</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <CodeBlock size="sm">
            <CodeBlockContent wrap>v24.18.0</CodeBlockContent>
          </CodeBlock>
        </TraceCollapsibleContent>
      </TraceCollapsible>
      <a href="#docs">
        <TraceLine>
          <TraceIcon>
            <FileGlyph />
          </TraceIcon>
          <TraceTitle>Read lib/docs.ts</TraceTitle>
        </TraceLine>
      </a>
    </Trace>
  )
}

// `status="complete"` and the status labels: the text after each row for the
// state it is in.
export function StatusLabels() {
  const labels = {
    runningLabel: "Running",
    completeLabel: "Done",
    errorLabel: "Failed",
  }
  return (
    <Trace className="w-full max-w-md">
      <TraceLine status="complete" {...labels}>
        <TraceIcon>
          <FileGlyph />
        </TraceIcon>
        <TraceTitle>Read the index</TraceTitle>
      </TraceLine>
      <TraceLine status="running" {...labels}>
        <TraceIcon>
          <SearchGlyph />
        </TraceIcon>
        <TraceTitle>Searching the docs</TraceTitle>
      </TraceLine>
      <TraceLine status="error" {...labels}>
        <TraceIcon>
          <TerminalGlyph />
        </TraceIcon>
        <TraceTitle>Ran the export</TraceTitle>
      </TraceLine>
    </Trace>
  )
}

// `appearance="outline"` frames the trace as a card; `spacing="sm"` makes it
// tighter.
export function Outline() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Outline</p>
        <Trace appearance="outline">
          <Steps />
        </Trace>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Outline, compact</p>
        <Trace appearance="outline" spacing="sm">
          <Steps />
        </Trace>
      </div>
    </div>
  )
}
