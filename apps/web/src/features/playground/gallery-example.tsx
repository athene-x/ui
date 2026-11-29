import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselStatus,
} from "@athene-x/ui/components/carousel"

const tips = [
  {
    title: "Find a customer",
    description: "Search by name or email from the Customers page.",
  },
  {
    title: "Resize the panels",
    description:
      "Drag the divider above or choose a preset from the Layout menu.",
  },
  {
    title: "Set a reporting period",
    description: "Select a start and end date in the Dates tab.",
  },
]

export function GalleryExample() {
  return (
    <Carousel carouselLabel="Playground tips">
      <CarouselContent>
        {tips.map(({ title, description }) => (
          <CarouselItem key={title} aria-label={title}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle render={<h2>{title}</h2>} />
              </CardHeader>
              <CardContent>
                <CardDescription>{description}</CardDescription>
              </CardContent>
            </Card>
          </CarouselItem>
        ))}
      </CarouselContent>
      <div className="flex items-center gap-2">
        <CarouselPrevious />
        <CarouselNext />
        <CarouselStatus />
      </div>
    </Carousel>
  )
}
