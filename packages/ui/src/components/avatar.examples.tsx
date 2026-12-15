import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarImage,
} from "@athene-x/ui/components/avatar"

const photo = (fill: string) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="${fill}"/><circle cx="20" cy="16" r="7" fill="#f8fafc"/><rect x="8" y="26" width="24" height="14" rx="7" fill="#f8fafc"/></svg>`
  )

const people = [
  { variant: "brand", name: "Jane Cooper", initials: "JC", fill: "#0f766e" },
  { variant: "success", name: "Wade Warren", initials: "WW", fill: "#475569" },
  { variant: "warning", name: "Jenny Wilson", initials: "JW", fill: "#7c3aed" },
] as const

// `variant` on `AvatarBadge`: the status dot in our brand, success and
// warning colours. `label` names each avatar.
export function BadgeVariants() {
  return (
    <div className="flex flex-wrap items-start gap-6">
      {people.map(({ variant, name, initials, fill }) => (
        <div key={variant} className="flex flex-col items-center gap-2">
          <Avatar size="lg" label={`${name}, ${variant}`}>
            <AvatarImage src={photo(fill)} alt="" />
            <AvatarFallback>{initials}</AvatarFallback>
            <AvatarBadge variant={variant} />
          </Avatar>
          <span className="text-sm text-muted-foreground capitalize">
            {variant}
          </span>
        </div>
      ))}
    </div>
  )
}
