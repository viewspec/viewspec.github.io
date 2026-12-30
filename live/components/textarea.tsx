import { Textarea } from "../ui/textarea"

function TextareaDemo() {
  return <Textarea placeholder="Type your message here." />
}

export const word = "TextArea";

export default function Screen() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <TextareaDemo />
    </div>
  )
}
