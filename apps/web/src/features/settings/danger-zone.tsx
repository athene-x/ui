"use client"

import { IconTrash } from "@tabler/icons-react"

import { Button } from "@athene-x/ui/components/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@athene-x/ui/components/dialog"

export function DangerZone() {
  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="destructive" startIcon={<IconTrash />} />}
      >
        Delete workspace
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this workspace?</DialogTitle>
          <DialogDescription>
            All customers, invoices and settings will be removed. This is a
            demo, so nothing is actually deleted.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Cancel
          </DialogClose>
          <DialogClose render={<Button variant="destructive" />}>
            Delete workspace
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
