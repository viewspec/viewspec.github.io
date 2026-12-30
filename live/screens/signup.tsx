import { useAction } from "../lib/action";
import { FormField, useForm } from "../lib/form";
import { TransitionLink } from "../lib/link";
import { useScreenTransition } from "../lib/mount";
import { Button } from "../ui/button";
import { FieldGroup } from "../ui/field";
import { Input } from "../ui/input";

export const word = "match";

export default function Signup() {
  const transition = useScreenTransition();
  const signUp = useAction({
    duplicatedEmail: "This email is already registered",
    network: "Please check your connection",
  });
  const form = useForm({
    name: { label: "Name", rules: ["required"] },
    email: { label: "Email", rules: ["required", "email"] },
    password: {
      label: "Password",
      type: "password",
      rules: ["required", "min 8", 'regex "[0-9]"', 'regex "[a-z]"', 'regex "[A-Z]"', 'regex "[!@#]"'],
    },
    confirmPassword: { label: "Confirm Password", type: "password", rules: ["required", "match password"] },
  });

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-4">
      <h1 className="cn-font-heading text-2xl font-semibold text-balance">Create Account</h1>
      <form className="w-full max-w-xs" {...form.submit(() => signUp.run(() => transition("Home")), signUp.clear)}>
        <FieldGroup>
          {signUp.alert}
          <FormField form={form} name="name">
            {({ input }) => <Input {...input} autoComplete="name" />}
          </FormField>
          <FormField form={form} name="email">
            {({ input }) => <Input {...input} autoComplete="email" />}
          </FormField>
          <FormField form={form} name="password">
            {({ input }) => <Input {...input} autoComplete="new-password" />}
          </FormField>
          <FormField form={form} name="confirmPassword">
            {({ input }) => <Input {...input} autoComplete="new-password" />}
          </FormField>
          <Button type="submit">Sign Up</Button>
        </FieldGroup>
      </form>
      <TransitionLink to="Login">Already have an account?</TransitionLink>
    </div>
  );
}
