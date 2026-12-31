import { BookmarkIcon } from "lucide-react"

import { Toggle } from "../ui/toggle"

function ToggleDemo() {
  return (
    <Toggle aria-label="Toggle bookmark" size="sm" variant="outline">
      <BookmarkIcon className="group-aria-pressed/toggle:fill-foreground" />
      Bookmark
    </Toggle>
  )
}

export const word = "Button";

export default function Screen() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <ToggleDemo />
    </div>
  )
}
