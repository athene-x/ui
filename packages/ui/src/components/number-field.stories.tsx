import type { Meta, StoryObj } from "@storybook/react-vite"
import { Fragment, useState } from "react"
import { expect, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@athene-x/ui/components/input-group"
import { NumberField } from "@athene-x/ui/components/number-field"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  inDark,
  referencePlay,
  silenceWarnings,
  spyOnConsole,
} from "../internal/story"

const meta = {
  title: "Components/NumberField",
  component: NumberField,
} satisfies Meta<typeof NumberField>
export default meta
type Story = StoryObj<typeof meta>

const groupOf = (input: Element) =>
  input.closest<HTMLElement>('[data-slot="input-group"]')!
const rootOf = (input: Element) =>
  input.closest<HTMLElement>('[data-slot="number-field"]')!
const box = (element: Element) => element.getBoundingClientRect()

/** Waits for the transitions running on `element`, so that colours are final. */
async function settled(element: Element) {
  await Promise.all(element.getAnimations().map((motion) => motion.finished))
}

const sizes = ["default", "lg"] as const

const minus = (
  <IconPlaceholder
    lucide="MinusIcon"
    tabler="IconMinus"
    hugeicons="MinusSignIcon"
    phosphor="MinusIcon"
    remixicon="RiSubtractLine"
    aria-hidden="true"
  />
)
const plus = (
  <IconPlaceholder
    lucide="PlusIcon"
    tabler="IconPlus"
    hugeicons="PlusSignIcon"
    phosphor="PlusIcon"
    remixicon="RiAddLine"
    aria-hidden="true"
  />
)

export const Basic: Story = {
  render: () => (
    <div className="w-56">
      <NumberField aria-label="Quantity" defaultValue={10} />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Quantity" })
    const group = groupOf(input)
    const increase = canvas.getByRole("button", { name: "Increase" })
    const decrease = canvas.getByRole("button", { name: "Decrease" })
    await expect(input).toHaveAttribute("aria-roledescription", "Number field")
    await expect(input).toHaveAttribute("inputmode", "numeric")
    await expect(input).toHaveValue("10")
    // M5: the root's slot is ours, the parts keep InputGroup's.
    await expect(input).toHaveAttribute("data-slot", "input-group-control")
    await expect(group).toHaveAttribute("role", "group")
    await expect(group.parentElement).toBe(rootOf(input))
    await expect(rootOf(input)).not.toHaveAttribute("data-size")
    await expect(group).not.toHaveAttribute("data-size")
    // nova: upstream's h-8 group and size-6 icon-xs buttons.
    await expect(group.offsetHeight).toBe(32)
    await expect(box(increase).width).toBe(24)
    await expect(increase).toHaveAttribute("tabindex", "-1")
    await expect(getComputedStyle(input).fontVariantNumeric).toBe(
      "tabular-nums"
    )
    await userEvent.click(increase)
    await expect(input).toHaveValue("11")
    await userEvent.click(decrease)
    await userEvent.click(decrease)
    await expect(input).toHaveValue("9")
    input.blur()
    await settled(group)
    const resting = getComputedStyle(group).boxShadow
    await userEvent.click(input)
    await expect(input).toHaveFocus()
    await settled(group)
    await expect(getComputedStyle(group).boxShadow).not.toBe(resting)
    await userEvent.keyboard("{ArrowUp}")
    await expect(input).toHaveValue("10")
    await userEvent.clear(input)
    await userEvent.type(input, "42")
    await userEvent.tab()
    await expect(input).toHaveValue("42")
  }),
}

export const Controlled: Story = {
  render: function Example() {
    const [amount, setAmount] = useState<number | null>(1250.5)
    return (
      <div className="grid w-64 gap-3">
        <NumberField
          aria-label="ยอดเงิน"
          value={amount}
          onValueChange={setAmount}
          locale="th"
          format={{ maximumFractionDigits: 2 }}
          step={0.5}
          incrementLabel="เพิ่ม"
          decrementLabel="ลด"
        />
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setAmount(2000)}>
            2,000
          </Button>
          <Button variant="outline" size="sm" onClick={() => setAmount(null)}>
            ล้าง
          </Button>
        </div>
        <output className="text-sm text-muted-foreground">
          {amount === null ? "ไม่มียอด" : `ยอด ${amount}`}
        </output>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "ยอดเงิน" })
    const output = canvas.getByRole("status")
    await expect(input).toHaveValue("1,250.5")
    await userEvent.click(canvas.getByRole("button", { name: "เพิ่ม" }))
    await expect(input).toHaveValue("1,251")
    await expect(output).toHaveTextContent("ยอด 1251")
    await userEvent.click(canvas.getByRole("button", { name: "2,000" }))
    await expect(input).toHaveValue("2,000")
    await userEvent.click(canvas.getByRole("button", { name: "ล้าง" }))
    await expect(input).toHaveValue("")
    await expect(output).toHaveTextContent("ไม่มียอด")
    await userEvent.click(input)
    await userEvent.type(input, "99.25")
    await userEvent.tab()
    await expect(input).toHaveValue("99.25")
    await expect(output).toHaveTextContent("ยอด 99.25")
  }),
}

export const Bounds: Story = {
  render: () => (
    <div className="w-56">
      <NumberField
        aria-label="Rating"
        defaultValue={8}
        min={0}
        max={10}
        step={2}
        largeStep={5}
      />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Rating" })
    const increase = canvas.getByRole("button", { name: "Increase" })
    const decrease = canvas.getByRole("button", { name: "Decrease" })
    await userEvent.click(increase)
    await expect(input).toHaveValue("10")
    // Unavailable as aria-disabled, so InputGroup does not dim (AtBound).
    await expect(increase).toHaveAttribute("aria-disabled", "true")
    // Button's own disabled opacity, restated, after its transition.
    await settled(increase)
    await expect(getComputedStyle(increase).opacity).toBe("0.5")
    await userEvent.click(input)
    await userEvent.keyboard("{Home}")
    await expect(input).toHaveValue("0")
    await expect(decrease).toHaveAttribute("aria-disabled", "true")
    await expect(increase).toHaveAttribute("aria-disabled", "false")
    await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}")
    await expect(input).toHaveValue("5")
    await userEvent.keyboard("{ArrowDown}")
    await expect(input).toHaveValue("3")
    await userEvent.keyboard("{End}")
    await expect(input).toHaveValue("10")
  }),
}

export const Sizes: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <NumberField aria-label="Default" defaultValue={1} />
      <NumberField size="lg" aria-label="Large" defaultValue={1} />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    // nova: upstream's h-8 group with size-6 icon-xs buttons, and `lg` is
    // cn-input-group-size-lg's h-9 with size-8 icon-sm buttons.
    const expected = { Default: [32, 24], Large: [36, 32] }
    for (const [name, [height, button]] of Object.entries(expected)) {
      const input = canvas.getByRole("textbox", { name })
      const group = groupOf(input)
      const increase = within(group).getByRole("button", { name: "Increase" })
      await expect(box(group).height, name).toBe(height)
      await expect(box(increase).width, name).toBe(button)
      await expect(box(increase).height, name).toBe(button)
      await expect(getComputedStyle(input).fontSize, name).toBe("14px")
      await expect(group, name).not.toHaveAttribute("data-size")
    }
  }),
}

export const PrefixAndPercent: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <NumberField
        aria-label="Price"
        defaultValue={499}
        prefix="฿"
        format={{ minimumFractionDigits: 2 }}
      />
      <NumberField
        aria-label="Discount"
        defaultValue={0.25}
        step={0.05}
        min={0}
        max={1}
        format={{ style: "percent" }}
        showSteppers={false}
      />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const price = canvas.getByRole("textbox", { name: "Price" })
    const discount = canvas.getByRole("textbox", { name: "Discount" })
    await expect(price).toHaveValue("499.00")
    const sign = canvas.getByText("฿")
    await expect(sign).toBeVisible()
    // The sign is between the decrease button and the number.
    await expect(box(sign).left).toBeGreaterThanOrEqual(
      box(within(groupOf(price)).getByRole("button", { name: "Decrease" }))
        .right
    )
    await expect(box(sign).right).toBeLessThanOrEqual(box(price).left)
    await expect(discount).toHaveValue("25%")
    await expect(groupOf(discount).querySelectorAll("button")).toHaveLength(0)
    // Positive control for the query above.
    await expect(groupOf(price).querySelectorAll("button")).toHaveLength(2)
    await userEvent.click(discount)
    await userEvent.keyboard("{ArrowUp}")
    await expect(discount).toHaveValue("30%")
  }),
}

// A plain Field (no Base UI props): FieldLabel's htmlFor names the input
// through the id, which reaches Base UI's input.
export const InField: Story = {
  beforeEach: spyOnConsole,
  render: function Example() {
    const [seats, setSeats] = useState<number | null>(null)
    const missing = seats === null
    return (
      <Field className="w-64" data-invalid={missing || undefined}>
        <FieldLabel htmlFor="seats">Seats</FieldLabel>
        <NumberField
          id="seats"
          value={seats}
          onValueChange={setSeats}
          min={1}
          max={500}
          placeholder="1 – 500"
          required
          invalid={missing}
          aria-describedby="seats-help seats-error"
        />
        <FieldDescription id="seats-help">
          One seat per team member.
        </FieldDescription>
        <FieldError
          id="seats-error"
          errors={missing ? [{ message: "Enter the seats." }] : []}
        />
      </Field>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Seats" })
    const group = groupOf(input)
    await expect(input).toHaveAttribute("id", "seats")
    await expect(input).toHaveAccessibleDescription(/One seat/)
    await expect(input).toBeRequired()
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await expect(input).toHaveAttribute("placeholder", "1 – 500")
    await settled(group)
    const invalidBorder = getComputedStyle(group).borderBottomColor
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Enter the seats."
    )
    await userEvent.click(canvas.getByText("Seats"))
    await expect(input).toHaveFocus()
    await userEvent.type(input, "12")
    await userEvent.tab()
    await expect(input).toHaveValue("12")
    await expect(input).not.toHaveAttribute("aria-invalid")
    await settled(group)
    await expect(getComputedStyle(group).borderBottomColor).not.toBe(
      invalidBorder
    )
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
    await userEvent.click(canvas.getByRole("button", { name: "Increase" }))
    await expect(input).toHaveValue("13")
    await expect(console.error).not.toHaveBeenCalled()
    await expect(console.warn).not.toHaveBeenCalled()
  }),
}

export const InvalidOutsideField: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <NumberField
        aria-label="Quantity"
        aria-describedby="quantity-help"
        defaultValue={0}
        invalid
      />
      <p id="quantity-help">Order at least one.</p>
      <span id="weight-label">Weight</span>
      <NumberField
        aria-labelledby="weight-label"
        defaultValue={2}
        invalid={false}
      />
      <NumberField aria-label="Stock" defaultValue={0} aria-invalid />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const quantity = canvas.getByRole("textbox", { name: "Quantity" })
    const weight = canvas.getByRole("textbox", { name: "Weight" })
    await expect(quantity).toHaveAttribute("aria-invalid", "true")
    await expect(quantity).toHaveAccessibleDescription("Order at least one.")
    await expect(weight).not.toHaveAttribute("aria-invalid")
    await settled(groupOf(quantity))
    await expect(getComputedStyle(groupOf(quantity)).borderTopColor).not.toBe(
      getComputedStyle(groupOf(weight)).borderTopColor
    )
    // A caller's aria-invalid reaches the input, not the root, and the group
    // shows it as it shows `invalid`.
    const stock = canvas.getByRole("textbox", { name: "Stock" })
    await expect(stock).toHaveAttribute("aria-invalid", "true")
    await expect(rootOf(stock)).not.toHaveAttribute("aria-invalid")
    await settled(groupOf(stock))
    await expect(getComputedStyle(groupOf(stock)).borderTopColor).toBe(
      getComputedStyle(groupOf(quantity)).borderTopColor
    )
    await expect(getComputedStyle(groupOf(stock)).borderBottomColor).toBe(
      getComputedStyle(groupOf(quantity)).borderBottomColor
    )
    // Still editable: invalid marks the control, it doesn't lock it.
    await userEvent.click(
      within(groupOf(quantity)).getByRole("button", { name: "Increase" })
    )
    await expect(quantity).toHaveValue("1")
    await expect(quantity).toHaveAttribute("aria-invalid", "true")
  }),
}

export const DisabledAndReadOnly: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <NumberField aria-label="Locked" defaultValue={3} disabled />
      <NumberField aria-label="Fixed" defaultValue={3} readOnly />
      <NumberField aria-label="Open" defaultValue={3} />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const locked = canvas.getByRole("textbox", { name: "Locked" })
    const fixed = canvas.getByRole("textbox", { name: "Fixed" })
    const open = canvas.getByRole("textbox", { name: "Open" })
    await expect(locked).toBeDisabled()
    await expect(getComputedStyle(locked).cursor).toBe("not-allowed")
    // nova: InputGroup tints a group with a disabled control.
    await expect(getComputedStyle(groupOf(locked)).backgroundColor).not.toBe(
      getComputedStyle(groupOf(open)).backgroundColor
    )
    const lockedIncrease = within(groupOf(locked)).getByRole("button", {
      name: "Increase",
    })
    await expect(lockedIncrease).toHaveAttribute("aria-disabled", "true")
    await userEvent.click(lockedIncrease, { pointerEventsCheck: 0 })
    await expect(locked).toHaveValue("3")
    await expect(
      within(groupOf(open)).getByRole("button", { name: "Increase" })
    ).toHaveAttribute("aria-disabled", "false")
    await expect(fixed).toHaveAttribute("readonly")
    const fixedIncrease = within(groupOf(fixed)).getByRole("button", {
      name: "Increase",
    })
    await expect(fixedIncrease).toHaveAttribute("data-readonly")
    await expect(fixedIncrease).toHaveAttribute("aria-disabled", "true")
    // Button's disabled look, restated, reaches read-only steppers too: dimmed,
    // and the pointer passes through.
    await settled(fixedIncrease)
    await expect(getComputedStyle(fixedIncrease).opacity).toBe("0.5")
    await expect(getComputedStyle(fixedIncrease).pointerEvents).toBe("none")
    await userEvent.click(fixedIncrease, { pointerEventsCheck: 0 })
    await expect(fixed).toHaveValue("3")
    await userEvent.click(fixed)
    await userEvent.keyboard("{ArrowUp}")
    await expect(fixed).toHaveValue("3")
    await userEvent.tab()
    await expect(locked).not.toHaveFocus()
  }),
}

export const NarrowWidth: Story = {
  render: () => (
    <div className="grid w-28 gap-3">
      <NumberField aria-label="Big" defaultValue={123456789} />
      <InputGroup>
        <InputGroupAddon>
          <InputGroupButton size="icon-xs" aria-label="Decrease">
            {minus}
          </InputGroupButton>
        </InputGroupAddon>
        <InputGroupInput aria-label="By hand" defaultValue="123,456,789" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-xs" aria-label="Increase">
            {plus}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Big" })
    const group = groupOf(input)
    await expect(input).toHaveValue("123,456,789")
    await expect(box(group).width).toBe(112)
    await expect(box(input).width).toBeGreaterThan(0)
    // The input and both buttons lie inside the group's box.
    for (const part of [input, ...within(group).getAllByRole("button")]) {
      await expect(box(part).left).toBeGreaterThanOrEqual(box(group).left)
      await expect(box(part).right).toBeLessThanOrEqual(box(group).right)
    }
    // Upstream's end add-on pulls its button into the group's padding with a
    // negative margin, so its box passes the group's padding edge: the group
    // scrolls by as much as the same InputGroup built by hand.
    const byHand = groupOf(canvas.getByRole("textbox", { name: "By hand" }))
    await expect(group.scrollWidth - group.clientWidth).toBe(
      byHand.scrollWidth - byHand.clientWidth
    )
  }),
}

export const FormSubmission: Story = {
  render: function Example() {
    const [submitted, setSubmitted] = useState("")
    return (
      <form
        className="grid w-56 gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          setSubmitted(`seats=${data.getAll("seats").join(",")}`)
        }}
      >
        <NumberField name="seats" aria-label="Seats" defaultValue={4} />
        <Button type="submit" size="sm" className="justify-self-start">
          Submit
        </Button>
        <output className="text-sm text-muted-foreground">{submitted}</output>
      </form>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Increase" }))
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
    await expect(canvas.getByRole("status")).toHaveTextContent(/^seats=5$/)
  }),
}

export const MinAboveMaxWarns: Story = {
  beforeEach: silenceWarnings,
  render: () => (
    <div className="w-56">
      <NumberField aria-label="Broken" min={10} max={5} />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Broken" })).toBeVisible()
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("min (10) is greater than max (5)")
    )
  }),
}

// P15 of input-group.stories.tsx: in maia, luma and rhea upstream's add-on
// text (InputGroupText) is muted-foreground on the group's tinted background,
// under 4.5:1, and upstream's own examples carry a contrast exception for it.
// So visible prefixes and suffixes here are icons, or a currency sign, which
// axe does not read as text.
const wallet = (
  <IconPlaceholder
    lucide="WalletIcon"
    tabler="IconWallet"
    hugeicons="WalletIcon"
    phosphor="WalletIcon"
    remixicon="RiWalletLine"
    aria-hidden="true"
  />
)
const cart = (
  <IconPlaceholder
    lucide="ShoppingCartIcon"
    tabler="IconShoppingCart"
    hugeicons="ShoppingCart01Icon"
    phosphor="ShoppingCartIcon"
    remixicon="RiShoppingCartLine"
    aria-hidden="true"
  />
)

// Runs in every style: at either `size` the field has the box, the buttons
// and the focus and invalid looks of an InputGroup of that size built by hand.
export const NumberFieldMatchesInputGroup: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      {sizes.map((size) => {
        const button = size === "lg" ? "icon-sm" : "icon-xs"
        return (
          <Fragment key={size}>
            {[false, true].map((invalid) => (
              <Fragment key={String(invalid)}>
                <NumberField
                  size={size}
                  aria-label={`field ${size} ${invalid}`}
                  invalid={invalid}
                  defaultValue={8}
                />
                <InputGroup size={size}>
                  <InputGroupAddon>
                    <InputGroupButton size={button} aria-label="Decrease">
                      {minus}
                    </InputGroupButton>
                  </InputGroupAddon>
                  <InputGroupInput
                    aria-label={`group ${size} ${invalid}`}
                    aria-invalid={invalid || undefined}
                    defaultValue="8"
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton size={button} aria-label="Increase">
                      {plus}
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
              </Fragment>
            ))}
          </Fragment>
        )
      })}
    </div>
  ),
  play: async ({ canvas }) => {
    const input = (name: string) => canvas.getByRole("textbox", { name })
    const shape = (control: Element) => {
      const group = groupOf(control)
      const { padding, borderWidth, borderRadius } = getComputedStyle(group)
      const [decrease, increase] = within(group).getAllByRole("button")
      const { paddingInlineStart, paddingInlineEnd, fontSize, height } =
        getComputedStyle(control)
      return {
        height: box(group).height,
        width: box(group).width,
        padding,
        borderWidth,
        borderRadius,
        input: [paddingInlineStart, paddingInlineEnd, fontSize, height],
        inputBox: [box(control).left - box(group).left, box(control).width],
        decrease: [box(decrease!).left - box(group).left, box(decrease!).width],
        increase: [
          box(group).right - box(increase!).right,
          box(increase!).width,
        ],
        icon: box(increase!.querySelector("svg")!).width,
      }
    }
    // sera has no focus ring: its focus shows on the bottom border.
    const look = (control: Element) => {
      const { boxShadow, borderTopColor, borderBottomColor, backgroundColor } =
        getComputedStyle(groupOf(control))
      return { boxShadow, borderTopColor, borderBottomColor, backgroundColor }
    }
    for (const size of sizes) {
      for (const invalid of [false, true]) {
        const label = `${size} ${invalid}`
        const field = input(`field ${label}`)
        const group = input(`group ${label}`)
        await expect(shape(field), label).toEqual(shape(group))
        await settled(groupOf(field))
        await settled(groupOf(group))
        const resting = look(field)
        await expect(resting, label).toEqual(look(group))
        const focused = []
        for (const control of [field, group]) {
          control.focus()
          await expect(control).toHaveFocus()
          await settled(groupOf(control))
          focused.push(look(control))
          control.blur()
          await settled(groupOf(control))
        }
        await expect(focused[0], label).toEqual(focused[1])
        // Guards against two controls that both show nothing on focus. An
        // invalid group already has its ring at rest.
        if (!invalid) await expect(focused[0], label).not.toEqual(resting)
      }
      // Guards against `invalid` reaching neither of them.
      await expect(
        look(input(`field ${size} true`)).borderBottomColor
      ).not.toBe(look(input(`field ${size} false`)).borderBottomColor)
    }
    // Guards against a `size` that reaches neither of them.
    await expect(shape(input("field lg false")).height).toBeGreaterThan(
      shape(input("field default false")).height
    )
  },
}

// Runs in every style. The root fills a flex row, where it would otherwise
// be as wide as its content, and the caller's width wins over its `w-full`.
export const NumberFieldClassNameWins: Story = {
  render: () => (
    <div className="grid gap-3">
      <div className="flex w-72">
        <NumberField aria-label="Fills" defaultValue={1} />
      </div>
      <div className="flex w-72">
        <NumberField aria-label="Sized" defaultValue={1} className="w-40" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const input = (name: string) => canvas.getByRole("textbox", { name })
    await expect(box(rootOf(input("Fills"))).width).toBe(288)
    await expect(box(rootOf(input("Sized"))).width).toBe(160)
    await expect(box(groupOf(input("Sized"))).width).toBe(160)
  },
}

// Runs in every style. A flex item is by default no narrower than its content;
// the root is, so beside a fixed sibling it takes only the room left.
export const ShrinksInFlexRow: Story = {
  render: () => (
    <div className="flex w-48 gap-2">
      <div className="w-24 shrink-0" />
      <NumberField aria-label="Squeezed" defaultValue={1} />
    </div>
  ),
  play: async ({ canvas }) => {
    const root = rootOf(canvas.getByRole("textbox", { name: "Squeezed" }))
    // 192px less the sibling and the gap.
    await expect(box(root).width).toBe(88)
    await expect(box(root).right).toBeLessThanOrEqual(
      box(root.parentElement!).right
    )
  },
}

// Runs in every style: decrease is on the start side of the line, increase
// on the end side, with the prefix and the suffix inside them.
export const RightToLeft: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <div dir="rtl">
        <NumberField
          aria-label="الكمية"
          defaultValue={3}
          prefix={wallet}
          suffix={cart}
          decrementLabel="إنقاص"
          incrementLabel="زيادة"
        />
      </div>
      <NumberField
        aria-label="Quantity"
        defaultValue={3}
        prefix={wallet}
        suffix={cart}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    // From the start of the line: decrease, prefix, input, suffix, increase.
    const order = (name: string, decrease: string, increase: string) => {
      const input = canvas.getByRole("textbox", { name })
      const group = within(groupOf(input))
      const [prefix, suffix] = [...groupOf(input).querySelectorAll("svg")]
        .filter((svg) => !svg.closest("button"))
        .map(box)
      return [
        box(group.getByRole("button", { name: decrease })),
        prefix!,
        box(input),
        suffix!,
        box(group.getByRole("button", { name: increase })),
      ]
    }
    const ltr = order("Quantity", "Decrease", "Increase")
    const rtl = order("الكمية", "إنقاص", "زيادة")
    for (let index = 1; index < ltr.length; index++) {
      await expect(ltr[index]!.left, `ltr ${index}`).toBeGreaterThanOrEqual(
        ltr[index - 1]!.right
      )
      await expect(rtl[index]!.right, `rtl ${index}`).toBeLessThanOrEqual(
        rtl[index - 1]!.left
      )
    }
  },
}

// Runs in every style. A stepper at its bound is unavailable but not
// `:disabled`: as the native disabled button Base UI makes it, InputGroup's
// `has-disabled` would dim the whole group in nova and lyra as if the field
// were disabled. The group looks like that of a field off its bound, and the
// play ends at the bound, so axe checks the value's contrast there. A
// read-only field's steppers were `aria-disabled` already; the restated
// disabled look dims them too, which the legacy component did not.
export const AtBound: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <NumberField aria-label="At max" defaultValue={5} max={5} />
      <NumberField aria-label="Read-only" defaultValue={3} readOnly />
      <NumberField aria-label="Free" defaultValue={3} />
      <NumberField aria-label="Disabled" defaultValue={3} disabled />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = (name: string) => canvas.getByRole("textbox", { name })
    const increaseOf = (name: string) =>
      within(groupOf(input(name))).getByRole("button", { name: "Increase" })
    const look = (name: string) => {
      const { opacity, backgroundColor } = getComputedStyle(
        groupOf(input(name))
      )
      return { opacity, backgroundColor }
    }
    for (const name of ["At max", "Read-only", "Free", "Disabled"]) {
      await settled(groupOf(input(name)))
      await settled(increaseOf(name))
    }
    for (const name of ["At max", "Read-only"]) {
      const increase = increaseOf(name)
      await expect(increase, name).toHaveAttribute("aria-disabled", "true")
      await expect(increase.matches(":disabled"), name).toBe(false)
      await expect(increase, name).toHaveAttribute("tabindex", "-1")
      await expect(
        Number(getComputedStyle(increase).opacity),
        name
      ).toBeLessThan(1)
      await expect(look(name), name).toEqual(look("Free"))
    }
    // The read-only stepper looks as unavailable as the one at the bound.
    await expect(getComputedStyle(increaseOf("Read-only")).opacity).toBe(
      getComputedStyle(increaseOf("At max")).opacity
    )
    // Positive controls: the free stepper is fully opaque, and in the styles
    // whose InputGroup dims a group with a disabled control (nova, lyra), a
    // disabled field's group differs from a free one: `look` would see it.
    await expect(increaseOf("Free")).toHaveAttribute("aria-disabled", "false")
    await expect(getComputedStyle(increaseOf("Free")).opacity).toBe("1")
    await expect(input("Disabled")).toBeDisabled()
    if (["nova", "lyra"].includes(__ATHENE_STYLE__)) {
      await expect(look("Disabled")).not.toEqual(look("Free"))
    }
  },
}

// Runs in every style. In a Field with Base UI's Field.Root props, FieldLabel
// names the input, the Field's invalid state reaches it, the steppers work,
// the focus ring shows and the form gets one value under the Field's name.
// Base UI reports misuse on the console, which must stay quiet. The play ends
// on a valid, filled field, which axe then checks.
export const InConnectedField: Story = {
  beforeEach: spyOnConsole,
  render: () => (
    <form className="grid w-72 gap-4" noValidate>
      <Field name="qty" validationMode="onBlur">
        <FieldLabel>Quantity</FieldLabel>
        <NumberField defaultValue={2} required />
        <FieldError match="valueMissing">Enter a quantity.</FieldError>
      </Field>
      <Field name="weight">
        <FieldLabel>Weight</FieldLabel>
        <NumberField defaultValue={5} />
      </Field>
    </form>
  ),
  play: async ({ canvas, canvasElement }) => {
    const qty = canvas.getByRole("textbox", { name: "Quantity" })
    const weight = canvas.getByRole("textbox", { name: "Weight" })
    for (const [text, input] of [
      ["Quantity", qty],
      ["Weight", weight],
    ] as const) {
      await expect(input.id, text).not.toBe("")
      await expect(canvas.getByText(text), text).toHaveAttribute(
        "for",
        input.id
      )
    }
    const ids = [...canvasElement.querySelectorAll("[id]")].map(({ id }) => id)
    await expect(new Set(ids).size).toBe(ids.length)

    const form = canvasElement.querySelector("form")!
    const group = groupOf(qty)
    await userEvent.click(
      within(group).getByRole("button", { name: "Increase" })
    )
    await expect(qty).toHaveValue("3")
    await expect(new FormData(form).getAll("qty")).toEqual(["3"])
    await expect(new FormData(form).getAll("weight")).toEqual(["5"])

    // sera draws the bottom border only.
    qty.blur()
    await settled(group)
    const resting = getComputedStyle(group)
    const restingBorder = resting.borderBottomColor
    const restingShadow = resting.boxShadow
    await userEvent.click(canvas.getByText("Quantity"))
    await expect(qty).toHaveFocus()
    await settled(group)
    await expect([
      getComputedStyle(group).boxShadow,
      getComputedStyle(group).borderBottomColor,
    ]).not.toEqual([restingShadow, restingBorder])

    await userEvent.clear(qty)
    qty.blur()
    await waitFor(() => expect(qty).toHaveAttribute("aria-invalid", "true"))
    await expect(qty).toHaveAccessibleDescription("Enter a quantity.")
    await expect(weight).not.toHaveAttribute("aria-invalid")
    await settled(group)
    await expect(getComputedStyle(group).borderBottomColor).not.toBe(
      restingBorder
    )

    await userEvent.click(qty)
    await userEvent.type(qty, "7")
    qty.blur()
    await waitFor(() => expect(qty).not.toHaveAttribute("aria-invalid"))
    await expect(new FormData(form).getAll("qty")).toEqual(["7"])
    await settled(group)
    await expect(getComputedStyle(group).borderBottomColor).toBe(restingBorder)
    await expect(console.error).not.toHaveBeenCalled()
    await expect(console.warn).not.toHaveBeenCalled()
  },
}

// Runs in every style: a null controlled value shows an empty field whose
// buttons still step. The second field gives the same queries a value.
export const NullValue: Story = {
  render: function Example() {
    const [empty, setEmpty] = useState<number | null>(null)
    const [filled, setFilled] = useState<number | null>(4)
    return (
      <div className="grid w-56 gap-3">
        <NumberField
          aria-label="Empty"
          value={empty}
          onValueChange={setEmpty}
        />
        <NumberField
          aria-label="Filled"
          value={filled}
          onValueChange={setFilled}
        />
        <output className="text-sm text-muted-foreground">
          {`empty=${empty} filled=${filled}`}
        </output>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const empty = canvas.getByRole("textbox", { name: "Empty" })
    const filled = canvas.getByRole("textbox", { name: "Filled" })
    const output = canvas.getByRole("status")
    await expect(empty).toHaveValue("")
    await expect(filled).toHaveValue("4")
    await expect(output).toHaveTextContent("empty=null filled=4")
    await userEvent.click(
      within(groupOf(empty)).getByRole("button", { name: "Increase" })
    )
    // Base UI seeds an empty field with 0, then steps from it.
    await expect(empty).toHaveValue("0")
    await expect(output).toHaveTextContent("empty=0 filled=4")
    await userEvent.click(
      within(groupOf(empty)).getByRole("button", { name: "Increase" })
    )
    await expect(empty).toHaveValue("1")
    await userEvent.click(
      within(groupOf(filled)).getByRole("button", { name: "Increase" })
    )
    await expect(filled).toHaveValue("5")
    await expect(output).toHaveTextContent("empty=1 filled=5")
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-56 gap-2">
      {sizes.map((size) => (
        <Fragment key={size}>
          <NumberField size={size} aria-label="empty" />
          <NumberField size={size} aria-label="value" defaultValue={12} />
          <NumberField
            size={size}
            aria-label="prefix and suffix"
            defaultValue={12}
            prefix={wallet}
            suffix={cart}
          />
          <NumberField
            size={size}
            aria-label="no steppers"
            defaultValue={12}
            showSteppers={false}
          />
          <NumberField
            size={size}
            aria-label="labels"
            defaultValue={12}
            incrementLabel="Add one"
            decrementLabel="Remove one"
          />
          <NumberField
            size={size}
            aria-label="invalid"
            defaultValue={12}
            invalid
          />
          <NumberField
            size={size}
            aria-label="disabled"
            defaultValue={12}
            disabled
          />
          <NumberField
            size={size}
            aria-label="read-only"
            defaultValue={12}
            readOnly
          />
        </Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
