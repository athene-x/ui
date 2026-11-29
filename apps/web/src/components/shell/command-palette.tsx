"use client"

import {
  IconPlus,
  IconSearch,
  IconSettings,
  IconShape,
  IconUsers,
} from "@tabler/icons-react"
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

const commands = [
  {
    name: "Customers",
    href: "/customers",
    icon: IconUsers,
    keywords: ["people", "contacts"],
  },
  {
    name: "New customer",
    href: "/customers/new",
    icon: IconPlus,
    keywords: ["create", "add", "invite"],
  },
  {
    name: "Settings",
    href: "/settings",
    icon: IconSettings,
    keywords: ["preferences"],
  },
  {
    name: "Playground",
    href: "/playground",
    icon: IconShape,
    keywords: ["examples", "components"],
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
      titleLabel="Go to page"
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
          <CommandGroup heading="Pages">
            {commands.map(({ name, href, icon: Icon, keywords }) => (
              <CommandItem
                key={href}
                value={name}
                keywords={keywords}
                onSelect={() => {
                  setOpen(false)
                  router.push(href)
                }}
              >
                <Icon aria-hidden="true" />
                {name}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
