import { Card, CardContent } from "@athene-x/ui/components/card"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselStatus,
} from "@athene-x/ui/components/carousel"

// `CarouselStatus`: the position under the slides, announced as it changes.
// `carouselLabel` names the carousel.
export function WithStatus() {
  return (
    <div className="w-full px-12">
      <Carousel
        carouselLabel="Featured products"
        className="mx-auto max-w-xs sm:max-w-sm"
      >
        <CarouselContent>
          {Array.from({ length: 5 }).map((_, index) => (
            <CarouselItem key={index}>
              <div className="style-luma:p-2.5 p-1">
                <Card>
                  <CardContent className="flex aspect-square items-center justify-center p-6">
                    <span className="text-4xl font-semibold">{index + 1}</span>
                  </CardContent>
                </Card>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
        <CarouselStatus />
      </Carousel>
    </div>
  )
}
