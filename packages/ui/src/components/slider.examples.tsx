import { Slider } from "@athene-x/ui/components/slider"

export function Default() {
  return (
    <div className="grid w-64 gap-3">
      <p className="text-sm font-medium">Volume</p>
      <Slider defaultValue={50} valueLabel="Volume" />
    </div>
  )
}

export function Range() {
  return (
    <div className="grid w-64 gap-3">
      <p className="text-sm font-medium">Price range</p>
      <Slider
        defaultValue={[20, 60]}
        minimumLabel="Minimum price"
        maximumLabel="Maximum price"
      />
    </div>
  )
}

export function Large() {
  return (
    <div className="grid w-64 gap-3">
      <p className="text-sm font-medium">Brightness</p>
      <Slider size="lg" defaultValue={70} valueLabel="Brightness" />
    </div>
  )
}
