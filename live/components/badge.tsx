import { Badge } from "../ui/badge"

export const word = "Badge";

export default function BadgeDemo() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <div className="flex w-full flex-wrap justify-center gap-2">
        <Badge>Badge</Badge>
        <Badge variant="secondary">Secondary</Badge>
        <Badge variant="destructive">Destructive</Badge>
        <Badge variant="outline">Outline</Badge>
      </div>
    </div>
  )
}
