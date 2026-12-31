import { AspectRatio } from "../ui/aspect-ratio"

export const word = "ratio";

export default function AspectRatioDemo() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <AspectRatio ratio={16 / 9} className="w-full max-w-sm rounded-lg bg-muted">
        <img
          src="/drawings/landscape.svg"
          alt="Photo"
          className="absolute inset-0 size-full rounded-lg object-cover grayscale dark:brightness-20"
        />
      </AspectRatio>
    </div>
  )
}
