import { useId } from "react";
import { Checkbox } from "../ui/checkbox";
import { Field, FieldLabel } from "../ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import type { useForm } from "./form";

/** A `.vl` `Checkbox` with its label beside it. */
export function CheckboxField({ label, checked, onCheckedChange, className }: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <Field orientation="horizontal" className={className}>
      <Checkbox id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
    </Field>
  );
}

/** A `.vl` `Select` for a `FormField`. It starts empty. */
export function SelectControl<Name extends string>({ field, options }: {
  field: ReturnType<ReturnType<typeof useForm<Name>>["field"]>;
  options: readonly string[];
}) {
  return (
    <Select value={field.value || null} onValueChange={(value: string | null) => field.set(value ?? "")}>
      <SelectTrigger {...field.control} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
