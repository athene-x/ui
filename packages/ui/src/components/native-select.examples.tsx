import { Label } from "@athene-x/ui/components/label"
import {
  NativeSelect,
  NativeSelectOption,
} from "@athene-x/ui/components/native-select"

const workspaces = (
  <>
    <NativeSelectOption value="sales">Sales</NativeSelectOption>
    <NativeSelectOption value="ops">Operations</NativeSelectOption>
    <NativeSelectOption value="support">Support</NativeSelectOption>
    <NativeSelectOption value="finance">Finance</NativeSelectOption>
  </>
)

export function Sizes() {
  return (
    <div className="grid w-56 gap-4">
      <div className="grid gap-2">
        <Label htmlFor="native-select-default">Workspace</Label>
        <NativeSelect
          id="native-select-default"
          className="w-full"
          defaultValue="sales"
        >
          {workspaces}
        </NativeSelect>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="native-select-lg">Workspace, large</Label>
        <NativeSelect
          id="native-select-lg"
          size="lg"
          className="w-full"
          defaultValue="sales"
        >
          {workspaces}
        </NativeSelect>
      </div>
    </div>
  )
}

export function List() {
  return (
    <div className="grid w-56 gap-2">
      <Label htmlFor="native-select-list">Workspaces</Label>
      <NativeSelect
        id="native-select-list"
        multiple
        size={4}
        className="w-full"
        selectClassName="[&_option:checked]:bg-accent [&_option:checked]:text-accent-foreground"
        defaultValue={["sales", "ops"]}
      >
        {workspaces}
      </NativeSelect>
    </div>
  )
}
