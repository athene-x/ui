import { IconPlus } from "@tabler/icons-react"

import { Button, buttonVariants } from "@athene-x/ui/components/button"
import {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  buttonGroupVariants,
} from "@athene-x/ui/components/button-group"
import { Checkbox } from "@athene-x/ui/components/checkbox"
import { CheckboxGroup } from "@athene-x/ui/components/checkbox-group"
import {
  FileUpload,
  FileUploadItem,
  FileUploadList,
} from "@athene-x/ui/components/file-upload"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@athene-x/ui/components/native-select"
import { NumberField } from "@athene-x/ui/components/number-field"
import { Slider } from "@athene-x/ui/components/slider"
import { Textarea } from "@athene-x/ui/components/textarea"
import { TimePicker } from "@athene-x/ui/components/time-picker"

/** Buttons and form controls, each with a visible label and no handler. */
export function Forms() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-2">
          <Button>Save</Button>
          <Button variant="outline" startIcon={<IconPlus />}>
            Add
          </Button>
          <Button variant="secondary" loading={false}>
            Send
          </Button>
          <a href="#buttons" className={buttonVariants({ variant: "link" })}>
            Link styled as a button
          </a>
        </div>

        <ButtonGroup>
          <ButtonGroupText>Sort</ButtonGroupText>
          <Button variant="outline">Newest</Button>
          <ButtonGroupSeparator />
          <Button variant="outline">Oldest</Button>
        </ButtonGroup>
        <fieldset
          aria-label="Zoom"
          className={buttonGroupVariants({ orientation: "vertical" })}
        >
          <Button variant="outline">Zoom in</Button>
          <Button variant="outline">Zoom out</Button>
        </fieldset>

        <div className="flex flex-col gap-2">
          <Label htmlFor="sc-name">Name</Label>
          <Input id="sc-name" name="name" defaultValue="Somchai" />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="sc-notes">Notes</Label>
          <Textarea id="sc-notes" name="notes" placeholder="Anything else" />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="sc-country">Country</Label>
          <NativeSelect id="sc-country" name="country" defaultValue="th">
            <NativeSelectOptGroup label="Asia">
              <NativeSelectOption value="th">Thailand</NativeSelectOption>
              <NativeSelectOption value="jp">Japan</NativeSelectOption>
            </NativeSelectOptGroup>
            <NativeSelectOption value="other">Other</NativeSelectOption>
          </NativeSelect>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Label id="sc-seats-label" htmlFor="sc-seats">
            Seats
          </Label>
          <NumberField
            id="sc-seats"
            aria-labelledby="sc-seats-label"
            name="seats"
            defaultValue={12}
            min={1}
            max={100}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="sc-start">Start time</Label>
          <TimePicker id="sc-start" name="start" defaultValue="09:30" />
        </div>

        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium">Volume</p>
          <Slider defaultValue={50} valueLabel="Volume" />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">Notifications</legend>
          <CheckboxGroup defaultValue={["email"]} aria-label="Notifications">
            <Label>
              <Checkbox value="email" /> Email
            </Label>
            <Label>
              <Checkbox value="sms" /> SMS
            </Label>
          </CheckboxGroup>
        </fieldset>

        <div className="flex flex-col gap-2">
          <Label htmlFor="sc-files">Attachments</Label>
          <FileUpload id="sc-files" hint="PDF, up to 5 MB" accept=".pdf" />
          <FileUploadList aria-label="Uploads">
            <FileUploadItem name="contract.pdf" bytes={482_000} />
            <FileUploadItem
              name="invoice.pdf"
              bytes={120_000}
              state="uploading"
              progress={40}
            />
          </FileUploadList>
        </div>
      </div>
    </div>
  )
}
