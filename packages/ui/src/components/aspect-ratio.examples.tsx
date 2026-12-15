import { AspectRatio } from "@athene-x/ui/components/aspect-ratio"

const picture =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#64748b"/><circle cx="100" cy="100" r="60" fill="#f8fafc"/></svg>'
  )

// Upstream ships no aspect ratio example, so this one shows the component:
// a square picture cropped to a 16:9 frame.
export function Default() {
  return (
    <figure className="w-full max-w-sm">
      <AspectRatio ratio={16 / 9} className="overflow-hidden rounded-lg">
        <img
          src={picture}
          alt="A white circle on grey"
          className="absolute inset-0 size-full object-cover"
        />
      </AspectRatio>
      <figcaption className="mt-2 text-sm text-muted-foreground">
        16:9 frame
      </figcaption>
    </figure>
  )
}
