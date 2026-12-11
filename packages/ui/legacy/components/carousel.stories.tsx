import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselStatus,
} from "@athene-x/ui/components/carousel"

const meta = {
  title: "Components/Carousel",
  component: Carousel,
} satisfies Meta<typeof Carousel>
export default meta
type Story = StoryObj<typeof meta>

function Features({ vertical = false }: { vertical?: boolean }) {
  return (
    <Carousel
      carouselLabel="Featured products"
      orientation={vertical ? "vertical" : "horizontal"}
      opts={{ duration: 0 }}
      className="w-56 max-w-full"
    >
      <CarouselContent>
        {["Bags", "Coats", "Shoes"].map((name) => (
          <CarouselItem key={name} aria-label={name}>
            <div className="grid h-full min-h-24 place-items-center rounded-md bg-muted p-4">
              <a
                href={`#${name.toLowerCase()}`}
                className="rounded-sm focus-visible:ring-2"
              >
                {name}
              </a>
            </div>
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

export const Keyboard: Story = {
  render: () => <Features />,
  play: async ({ canvas }) => {
    const carousel = canvas.getByRole("region", { name: "Featured products" })
    const next = within(carousel).getByRole("button", { name: "Next slide" })
    const previous = within(carousel).getByRole("button", {
      name: "Previous slide",
    })
    const status = within(carousel).getByRole("status")
    await waitFor(() =>
      expect(next).not.toHaveAttribute("aria-disabled", "true")
    )
    await expect(previous).toHaveAttribute("aria-disabled", "true")
    await expect(getComputedStyle(next).height).toBe("36px")
    await expect(getComputedStyle(carousel).width).toBe("224px")
    const coats = within(carousel).getByRole("link", { name: "Coats" })
    const coatSlide = coats.closest('[data-slot="carousel-item"]')
    await waitFor(() => expect(coatSlide).toHaveAttribute("inert"))
    await userEvent.tab()
    await expect(
      within(carousel).getByRole("link", { name: "Bags" })
    ).toHaveFocus()
    coats.focus()
    await expect(coats).not.toHaveFocus()
    await userEvent.click(next)
    await expect(status).toHaveTextContent("2 of 3")
    await waitFor(() => expect(coatSlide).not.toHaveAttribute("inert"))
    await userEvent.keyboard("{ArrowRight}")
    await expect(status).toHaveTextContent("3 of 3")
    await expect(next).toHaveAttribute("aria-disabled", "true")
    await expect(next).toHaveFocus()
    await userEvent.keyboard("{ArrowLeft}")
    await expect(status).toHaveTextContent("2 of 3")
  },
}

export const Vertical: Story = {
  render: () => <Features vertical />,
  play: async ({ canvas }) => {
    const carousel = canvas.getByRole("region")
    const track = carousel.querySelector('[data-slot="carousel-track"]')!
    const next = within(carousel).getByRole("button", { name: "Next slide" })
    const status = within(carousel).getByRole("status")
    await waitFor(() =>
      expect(next).not.toHaveAttribute("aria-disabled", "true")
    )
    await expect(getComputedStyle(track).flexDirection).toBe("column")
    await userEvent.click(next)
    await userEvent.keyboard("{ArrowDown}")
    await expect(status).toHaveTextContent("3 of 3")
    await userEvent.keyboard("{ArrowUp}")
    await expect(status).toHaveTextContent("2 of 3")
  },
}

export const Translated: Story = {
  render: () => (
    <Carousel
      carouselLabel="معرض الصور"
      carouselRoleLabel="معرض"
      slideRoleLabel="صورة"
      dir="rtl"
      opts={{ duration: 0 }}
    >
      <CarouselContent>
        <CarouselItem>
          <p>شوارع</p>
        </CarouselItem>
        <CarouselItem>
          <p>أسواق</p>
        </CarouselItem>
      </CarouselContent>
      <div className="flex items-center gap-2">
        <CarouselPrevious previousLabel="السابق" size="icon-sm" />
        <CarouselNext nextLabel="التالي" size="icon-sm" />
        <CarouselStatus
          positionLabel={(position, total) => `${position} من ${total}`}
        />
      </div>
    </Carousel>
  ),
  play: async ({ canvas }) => {
    const carousel = canvas.getByRole("region", { name: "معرض الصور" })
    const next = canvas.getByRole("button", { name: "التالي" })
    const status = canvas.getByRole("status")
    await waitFor(() =>
      expect(next).not.toHaveAttribute("aria-disabled", "true")
    )
    await expect(getComputedStyle(carousel).direction).toBe("rtl")
    await expect(getComputedStyle(next).height).toBe("32px")
    await userEvent.tab()
    await userEvent.tab()
    await expect(next).toHaveFocus()
    await userEvent.keyboard("{ArrowLeft}")
    await expect(status).toHaveTextContent("2 من 2")
  },
}

export const Empty: Story = {
  render: () => (
    <Carousel aria-label="Saved products">
      <CarouselContent />
      <p>No saved products</p>
      <div className="flex gap-2">
        <CarouselPrevious />
        <CarouselNext />
        <CarouselStatus />
      </div>
    </Carousel>
  ),
  play: async ({ canvas }) => {
    const next = canvas.getByRole("button", { name: "Next slide" })
    await expect(next).toHaveAttribute("aria-disabled", "true")
    await expect(getComputedStyle(next).opacity).toBe("0.5")
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement()
    await expect(canvas.queryByRole("group")).toBeNull()
  },
}

function documentTheme(theme: "bold" | "soft" | "editorial") {
  return () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = theme
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  }
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => <Features />,
  play: async ({ canvas }) => {
    const next = canvas.getByRole("button", { name: "Next slide" })
    await waitFor(() =>
      expect(next).not.toHaveAttribute("aria-disabled", "true")
    )
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(next).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--control-border-width").trim()
    )
    await userEvent.click(next)
    await expect(canvas.getByRole("status")).toHaveTextContent("2 of 3")
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}

const onApi = fn()

export const SlideNamesAndApi: Story = {
  beforeEach: () => onApi.mockClear(),
  render: () => (
    <Carousel
      setApi={onApi}
      opts={{ duration: 0 }}
      slidePositionLabel={(position, total) => `Photo ${position} of ${total}`}
      className="w-56 max-w-full"
    >
      <CarouselContent>
        <CarouselItem>
          <p>Streets</p>
        </CarouselItem>
        <CarouselItem aria-label="Night markets">
          <p>Markets</p>
        </CarouselItem>
        <CarouselItem>
          <p>Temples</p>
        </CarouselItem>
      </CarouselContent>
      <div className="flex items-center gap-2">
        <CarouselPrevious onClick={(event) => event.preventDefault()} />
        <CarouselNext />
        <CarouselStatus />
      </div>
    </Carousel>
  ),
  play: async ({ canvas }) => {
    const carousel = canvas.getByRole("region", { name: "Slides" })
    await expect(carousel).toHaveAttribute("aria-roledescription", "carousel")
    const next = canvas.getByRole("button", { name: "Next slide" })
    const previous = canvas.getByRole("button", { name: "Previous slide" })
    const status = canvas.getByRole("status")
    await waitFor(() =>
      expect(next).not.toHaveAttribute("aria-disabled", "true")
    )
    await expect(next).toHaveAttribute(
      "aria-controls",
      carousel.querySelector('[data-slot="carousel-content"]')!.id
    )

    // Slides are named by position unless they bring their own name.
    const slides = [...carousel.querySelectorAll('[data-slot="carousel-item"]')]
    await expect(
      slides.map((slide) => slide.getAttribute("aria-label"))
    ).toEqual(["Photo 1 of 3", "Night markets", "Photo 3 of 3"])
    await expect(
      canvas.getByRole("group", { name: "Photo 1 of 3" })
    ).toHaveAttribute("aria-roledescription", "slide")

    await expect(onApi).toHaveBeenCalledOnce()
    const api = onApi.mock.calls[0]![0]
    api.scrollTo(2, true)
    await waitFor(() => expect(status).toHaveTextContent("3 of 3"))

    // A click handler that prevents the default cancels the scroll.
    await userEvent.click(previous)
    await expect(status).toHaveTextContent("3 of 3")

    // Arrow keys with a modifier are left to the browser.
    previous.focus()
    await userEvent.keyboard("{Control>}{ArrowLeft}{/Control}")
    await expect(status).toHaveTextContent("3 of 3")
    await userEvent.keyboard("{ArrowLeft}")
    await expect(status).toHaveTextContent("2 of 3")
  },
}
