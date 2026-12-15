import {
  Attachment,
  AttachmentContent,
  AttachmentMedia,
  AttachmentTitle,
} from "@athene-x/ui/components/attachment"
import { Spinner } from "@athene-x/ui/components/spinner"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

const FileIcon = () => (
  <IconPlaceholder
    lucide="FileTextIcon"
    tabler="IconFileText"
    hugeicons="FileIcon"
    phosphor="FileTextIcon"
    remixicon="RiFileTextLine"
  />
)

// `uploadingLabel`, `processingLabel`, `errorLabel` and `doneLabel`: the
// status line under each file, for the state it is in.
export function StatusLabels() {
  const labels = {
    uploadingLabel: "Uploading · 64%",
    processingLabel: "Processing document",
    errorLabel: "Upload failed, try again",
    doneLabel: "Uploaded",
  }
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <Attachment state="uploading" className="w-full" {...labels}>
        <AttachmentMedia>
          <Spinner />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>design-system.zip</AttachmentTitle>
        </AttachmentContent>
      </Attachment>
      <Attachment state="processing" className="w-full" {...labels}>
        <AttachmentMedia>
          <FileIcon />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>market-research.pdf</AttachmentTitle>
        </AttachmentContent>
      </Attachment>
      <Attachment state="error" className="w-full" {...labels}>
        <AttachmentMedia>
          <FileIcon />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>quarterly-report.xlsx</AttachmentTitle>
        </AttachmentContent>
      </Attachment>
      <Attachment state="done" className="w-full" {...labels}>
        <AttachmentMedia>
          <FileIcon />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>sales-dashboard.pdf</AttachmentTitle>
        </AttachmentContent>
      </Attachment>
    </div>
  )
}
