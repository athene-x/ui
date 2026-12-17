"use client"

import { IconPlus, IconSearch } from "@tabler/icons-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { Button } from "@athene-x/ui/components/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@athene-x/ui/components/command"

import { pages } from "@/components/shell/pages"

const actions = [
  {
    title: "New customer",
    href: "/customers/new",
    icon: IconPlus,
    keywords: ["create", "add", "invite"],
  },
]

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== "k"
      )
        return
      event.preventDefault()
      setOpen((current) => !current)
    }

    window.addEventListener("keydown", handleShortcut)
    return () => window.removeEventListener("keydown", handleShortcut)
  }, [])

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Go to page"
      description="Search for a page to open"
      trigger={
        <Button
          variant="ghost"
          size="icon"
          aria-label="Search pages"
          aria-keyshortcuts="Meta+K Control+K"
        >
          <IconSearch aria-hidden="true" />
        </Button>
      }
    >
      <Command label="Search pages" vimBindings={false}>
        <CommandInput placeholder="Search pages" />
        <CommandList label="Matching pages">
          <CommandEmpty emptyLabel="No matching pages" />
          {[
            { heading: "Pages", items: pages },
            { heading: "Actions", items: actions },
          ].map(({ heading, items }) => (
            <CommandGroup key={heading} heading={heading}>
              {items.map(({ title, href, icon: Icon, keywords }) => (
                <CommandItem
                  key={href}
                  value={title}
                  keywords={keywords}
                  onSelect={() => {
                    setOpen(false)
                    router.push(href)
                  }}
                >
                  <Icon aria-hidden="true" />
                  {title}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
