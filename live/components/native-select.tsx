import {
  NativeSelect,
  NativeSelectOption,
} from "../ui/native-select"

function NativeSelectDemo() {
  return (
    <NativeSelect>
      <NativeSelectOption value="">Select status</NativeSelectOption>
      <NativeSelectOption value="todo">Todo</NativeSelectOption>
      <NativeSelectOption value="in-progress">In Progress</NativeSelectOption>
      <NativeSelectOption value="done">Done</NativeSelectOption>
      <NativeSelectOption value="cancelled">Cancelled</NativeSelectOption>
    </NativeSelect>
  )
}

export const word = "Select";

export default function Screen() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <NativeSelectDemo />
    </div>
  )
}
