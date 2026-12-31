import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "../ui/avatar"

export const word = "Layer";

export default function AvatarDemo() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <div className="flex flex-row flex-wrap items-center gap-6 md:gap-12">
        <Avatar>
          <AvatarImage
            src="/drawings/avatar-1.svg"
            alt="@shadcn"
            className="grayscale"
          />
          <AvatarFallback>CN</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarImage
            src="/drawings/avatar-2.svg"
            alt="@evilrabbit"
          />
          <AvatarFallback>ER</AvatarFallback>
          <AvatarBadge className="bg-green-600 dark:bg-green-800" />
        </Avatar>
        <AvatarGroup className="grayscale">
          <Avatar>
            <AvatarImage src="/drawings/avatar-1.svg" alt="@shadcn" />
            <AvatarFallback>CN</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarImage
              src="/drawings/avatar-3.svg"
              alt="@maxleiter"
            />
            <AvatarFallback>LR</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarImage
              src="/drawings/avatar-2.svg"
              alt="@evilrabbit"
            />
            <AvatarFallback>ER</AvatarFallback>
          </Avatar>
          <AvatarGroupCount>+3</AvatarGroupCount>
        </AvatarGroup>
      </div>
    </div>
  )
}
