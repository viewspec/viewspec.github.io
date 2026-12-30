import { useState, type FormEvent } from "react";
import { useAction } from "../lib/action";
import { CheckboxField, SelectControl } from "../lib/controls";
import { FormField, useForm } from "../lib/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Button, buttonVariants } from "../ui/button";
import { FieldGroup } from "../ui/field";
import { Input } from "../ui/input";

export const word = "shared";
export const extraData = true;

export default function AccountSettings() {
  const save = useAction({
    validationFailed: "Please review the highlighted settings",
    network: "Unable to save settings",
  });
  const form = useForm({
    displayName: { label: "Display name", rules: ["required", "max 80"] },
    email: { label: "Email", rules: ["required", "email"] },
    timezone: { label: "Timezone", rules: ["required"] },
    weeklySummaryEmail: { label: "Weekly summary email" },
  });
  const [status, setStatus] = useState("");
  const [confirming, setConfirming] = useState(false);
  const weekly = form.field("weeklySummaryEmail");
  const { onSubmit, ...formProps } = form.submit(() => save.run(() => setStatus("Settings saved")), save.clear);

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 p-4">
      <h1 className="cn-font-heading text-2xl font-semibold text-balance">Account Settings</h1>
      <form
        {...formProps}
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          setStatus("");
          onSubmit(event);
        }}
      >
        <FieldGroup>
          {save.alert}
          <FormField form={form} name="displayName">
            {({ input }) => <Input {...input} autoComplete="name" />}
          </FormField>
          <FormField form={form} name="email">
            {({ input }) => <Input {...input} autoComplete="email" />}
          </FormField>
          <FormField form={form} name="timezone">
            {(field) => <SelectControl field={field} options={["UTC", "Asia/Seoul", "Europe/Berlin", "America/New_York"]} />}
          </FormField>
          <CheckboxField
            label={weekly.label}
            checked={weekly.value === "true"}
            onCheckedChange={(checked) => weekly.set(checked ? "true" : "")}
          />
          <Button type="submit">Save Settings</Button>
        </FieldGroup>
      </form>
      <p role="status" className="text-sm empty:sr-only">
        {status}
      </p>
      <a
        href="#"
        className={buttonVariants({ variant: "link", className: "-ml-2.5 self-start text-destructive" })}
        onClick={(event) => {
          event.preventDefault();
          setConfirming(true);
        }}
      >
        Delete account
      </a>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete account?</AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setStatus("Account deleted");
                setConfirming(false);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
