import { useAction } from "../lib/action";
import { FormField, useForm } from "../lib/form";
import { TransitionLink } from "../lib/link";
import { useScreenTransition } from "../lib/mount";
import { Button } from "../ui/button";
import { FieldGroup } from "../ui/field";
import { Input } from "../ui/input";

export const word = "regex";

export default function Login() {
  const transition = useScreenTransition();
  const login = useAction({
    unauthorized: "Invalid email or password",
    network: "Please check your connection",
  });
  const form = useForm({
    email: { label: "Email", rules: ["required", "email"] },
    password: {
      label: "Password",
      type: "password",
      rules: ["required", "min 8", 'regex "[0-9]"', 'regex "[a-z]"', 'regex "[A-Z]"', 'regex "[!@#]"'],
    },
  });

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-4">
      <h1 className="cn-font-heading text-2xl font-semibold text-balance">Welcome Back</h1>
      <form className="w-full max-w-xs" {...form.submit(() => login.run(() => transition("Home")), login.clear)}>
        <FieldGroup>
          {login.alert}
          <FormField form={form} name="email">
            {({ input }) => <Input {...input} autoComplete="email" />}
          </FormField>
          <FormField form={form} name="password">
            {({ input }) => <Input {...input} autoComplete="current-password" />}
          </FormField>
          <Button type="submit">Login</Button>
        </FieldGroup>
      </form>
      <div className="flex flex-col items-center">
        <TransitionLink to="Password Reset">Forgot Password?</TransitionLink>
        <TransitionLink to="Sign Up">Create Account</TransitionLink>
      </div>
    </div>
  );
}
