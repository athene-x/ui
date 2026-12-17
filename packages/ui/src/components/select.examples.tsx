import { Label } from "@athene-x/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@athene-x/ui/components/select"

const statuses = { active: "Active", paused: "Paused", closed: "Closed" }

function Statuses() {
  return (
    <SelectContent>
      <SelectItem value="active">Active</SelectItem>
      <SelectItem value="paused">Paused</SelectItem>
      <SelectItem value="closed">Closed</SelectItem>
    </SelectContent>
  )
}

export function Sizes() {
  return (
    <div className="grid w-56 gap-4">
      <div className="grid gap-2">
        <Label id="select-default-label">Status</Label>
        <Select items={statuses} defaultValue="active">
          <SelectTrigger aria-labelledby="select-default-label">
            <SelectValue />
          </SelectTrigger>
          <Statuses />
        </Select>
      </div>
      <div className="grid gap-2">
        <Label id="select-lg-label">Status, large</Label>
        <Select items={statuses} defaultValue="active">
          <SelectTrigger size="lg" aria-labelledby="select-lg-label">
            <SelectValue />
          </SelectTrigger>
          <Statuses />
        </Select>
      </div>
    </div>
  )
}

// Open, to show the option `emptyLabel` adds when there are none. The list
// opens below the trigger so that both show.
export function EmptyList() {
  return (
    <div className="grid h-40 w-56 content-start gap-2">
      <Label id="select-empty-label">Assignee</Label>
      <Select items={{}} defaultOpen>
        <SelectTrigger aria-labelledby="select-empty-label" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          alignItemWithTrigger={false}
          emptyLabel="No people found"
          listLabel="People"
        />
      </Select>
    </div>
  )
}
