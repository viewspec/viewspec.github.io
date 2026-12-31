import { Kbd, KbdGroup } from "../ui/kbd"

function KbdDemo() {
  return (
    <div className="flex flex-col items-center gap-4">
      <KbdGroup>
        <Kbd>⌘</Kbd>
        <Kbd>⇧</Kbd>
        <Kbd>⌥</Kbd>
        <Kbd>⌃</Kbd>
      </KbdGroup>
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <span>+</span>
        <Kbd>B</Kbd>
      </KbdGroup>
    </div>
  )
}

export const word = "Badge";

export default function Screen() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <KbdDemo />
    </div>
  )
}
