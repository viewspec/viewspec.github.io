import { Slider } from "../ui/slider"

function SliderDemo() {
  return (
    <Slider
      defaultValue={[75]}
      max={100}
      step={1}
      className="mx-auto w-full max-w-xs"
    />
  )
}

export const word = "Slider";

export default function Screen() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <SliderDemo />
    </div>
  )
}
