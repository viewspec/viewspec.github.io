import { useId, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Field, FieldError, FieldLabel } from "../ui/field";

const needs = {
  "[0-9]": "a number",
  "[a-z]": "a lowercase letter",
  "[A-Z]": "an uppercase letter",
  "[!@#]": "one of ! @ #",
};

/** A validation line, written as in the `.vsp`. */
export type Rule =
  | "required"
  | "email"
  | `min ${number}`
  | `max ${number}`
  | `regex "${keyof typeof needs}"`
  | `match ${string}`;

export interface FieldSpec {
  label: string;
  /** Defaults to `email` when the rules hold `email`, else `text`. */
  type?: "text" | "email" | "password" | "number";
  rules?: readonly Rule[];
}

function firstError(name: string, fields: Record<string, FieldSpec>, values: Record<string, string>, badInput: boolean) {
  const { label, type, rules = [] } = fields[name];
  const value = values[name];
  if (badInput) return `${label} must be a number.`;
  for (const rule of rules) {
    const [kind, argument = ""] = rule.split(" ");
    if (kind === "required") {
      if (!value.trim()) return `${label} is required.`;
    } else if (kind === "match") {
      if (value !== values[argument]) return `${label} does not match ${fields[argument].label}.`;
    } else if (!value) {
      continue;
    } else if (kind === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address.";
    } else if (kind === "regex") {
      const need = Object.entries(needs).find(([pattern]) => rule === `regex "${pattern}"`);
      if (need && !new RegExp(need[0]).test(value)) return `${label} needs ${need[1]}.`;
    } else {
      const size = type === "number" ? Number(value) : value.length;
      const unit = type === "number" ? "" : " characters";
      if (kind === "min" && size < Number(argument)) return `${label} must be at least ${argument}${unit}.`;
      if (kind === "max" && size > Number(argument)) return `${label} must be at most ${argument}${unit}.`;
    }
  }
}

/**
 * A `.vsp` form. Give the fields in `.vsp` order. Values are strings.
 * Spread `submit(action, stopped)` on the `<form>`: `action` runs only when every field is valid, else `stopped` runs.
 */
export function useForm<Name extends string>(fields: Record<Name, FieldSpec>, initial: Partial<Record<Name, string>> = {}) {
  const prefix = useId();
  const names = Object.keys(fields) as Name[];
  const [values, setValues] = useState(
    () => Object.fromEntries(names.map((name) => [name, initial[name] ?? ""])) as Record<Name, string>,
  );
  const [errors, setErrors] = useState<Partial<Record<Name, string>>>({});

  const field = (name: Name) => {
    const { label, type, rules } = fields[name];
    const id = `${prefix}${name}`;
    const error = errors[name];
    const set = (value: string) => {
      setValues((last) => ({ ...last, [name]: value }));
      setErrors((last) => ({ ...last, [name]: undefined }));
    };
    const control = {
      id,
      name,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? `${id}-error` : undefined,
    };
    const input = {
      ...control,
      type: type ?? (rules?.includes("email") ? "email" : "text"),
      value: values[name],
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(event.target.value),
      onInput: () => setErrors((last) => ({ ...last, [name]: undefined })),
    };
    return { label, error, value: values[name], set, control, input };
  };

  const submit = (action: (values: Record<Name, string>) => void, stopped?: () => void) => ({
    noValidate: true,
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;
      const found: Partial<Record<Name, string>> = {};
      for (const name of names) {
        const control = form.elements.namedItem(name);
        const badInput = control instanceof HTMLInputElement && control.validity.badInput;
        found[name] = firstError(name, fields, values, badInput);
      }
      const invalid = names.some((name) => found[name]);
      flushSync(() => {
        setErrors(found);
        if (invalid) stopped?.();
      });
      if (invalid) form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      else action(values);
    },
  });

  return { values, field, submit };
}

/**
 * The label, control, and error of one field. Spread `input` on an `Input` or `Textarea`;
 * for other controls spread `control` and use `value` and `set`.
 */
export function FormField<Name extends string>({ form, name, hideLabel, children }: {
  form: ReturnType<typeof useForm<Name>>;
  name: Name;
  hideLabel?: boolean;
  children: (field: ReturnType<ReturnType<typeof useForm<Name>>["field"]>) => ReactNode;
}) {
  const field = form.field(name);
  return (
    <Field data-invalid={field.error ? true : undefined}>
      <FieldLabel htmlFor={field.control.id} className={hideLabel ? "sr-only" : undefined}>
        {field.label}
      </FieldLabel>
      {children(field)}
      {field.error && <FieldError id={`${field.control.id}-error`}>{field.error}</FieldError>}
    </Field>
  );
}
