import { ArrowUpIcon } from "lucide-react"

import { Button } from "../ui/button"

export const word = "Button";

export default function ButtonDemo() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <div className="flex flex-wrap items-center gap-2 md:flex-row">
        <Button variant="outline">Button</Button>
        <Button variant="outline" size="icon" aria-label="Submit">
          <ArrowUpIcon />
        </Button>
      </div>
    </div>
  )
}
