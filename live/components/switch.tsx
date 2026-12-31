import { Label } from "../ui/label"
import { Switch } from "../ui/switch"

function SwitchDemo() {
  return (
    <div className="flex items-center space-x-2">
      <Switch id="airplane-mode" />
      <Label htmlFor="airplane-mode">Airplane Mode</Label>
    </div>
  )
}

export const word = "Switch";

export default function Screen() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <SwitchDemo />
    </div>
  )
}
