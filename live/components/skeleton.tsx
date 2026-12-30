import { Skeleton } from "../ui/skeleton"

function SkeletonDemo() {
  return (
    <div className="flex items-center gap-4">
      <Skeleton className="h-12 w-12 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-[250px]" />
        <Skeleton className="h-4 w-[200px]" />
      </div>
    </div>
  )
}

export const word = "Skeleton";

export default function Screen() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <div className="relative min-w-0 overflow-x-auto">
        <div className="w-max">
          <SkeletonDemo />
        </div>
      </div>
    </div>
  )
}
