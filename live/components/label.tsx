import { Checkbox } from "../ui/checkbox"
import { Label } from "../ui/label"

function LabelDemo() {
  return (
    <div className="flex gap-2">
      <Checkbox id="terms" />
      <Label htmlFor="terms">Accept terms and conditions</Label>
    </div>
  )
}

export const word = "Checkbox";

export default function Screen() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <LabelDemo />
    </div>
  )
}
