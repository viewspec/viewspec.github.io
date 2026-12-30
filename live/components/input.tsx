import {
  Field,
  FieldDescription,
  FieldLabel,
} from "../ui/field"
import { Input } from "../ui/input"

function InputDemo() {
  return (
    <Field>
      <FieldLabel htmlFor="input-demo-api-key">API Key</FieldLabel>
      <Input id="input-demo-api-key" type="password" placeholder="sk-..." />
      <FieldDescription>
        Your API key is encrypted and stored securely.
      </FieldDescription>
    </Field>
  )
}

export const word = "API Key";

export default function Screen() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <InputDemo />
      </div>
    </div>
  )
}
