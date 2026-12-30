import { useAction } from "../lib/action";
import { SelectControl } from "../lib/controls";
import { FormField, useForm } from "../lib/form";
import { TransitionLink } from "../lib/link";
import { useScreenTransition } from "../lib/mount";
import { Button } from "../ui/button";
import { FieldGroup } from "../ui/field";
import { Input } from "../ui/input";

export const word = "Image";
export const extraData = true;

function WelcomeIllustration() {
  return (
    <svg role="img" aria-label="Welcome illustration" viewBox="0 0 160 112" className="h-28 w-40 shrink-0">
      <rect className="fill-muted stroke-border" x="1" y="1" width="158" height="110" rx="12" />
      <g className="fill-background stroke-border">
        <rect x="14" y="16" width="38" height="80" rx="6" />
        <rect x="61" y="16" width="38" height="80" rx="6" />
        <rect x="108" y="16" width="38" height="80" rx="6" />
      </g>
      <g className="fill-muted-foreground">
        <rect x="20" y="24" width="26" height="14" rx="3" />
        <rect x="20" y="44" width="26" height="22" rx="3" opacity="0.5" />
        <rect x="67" y="24" width="26" height="22" rx="3" opacity="0.5" />
        <rect className="fill-primary" x="114" y="24" width="26" height="14" rx="3" />
      </g>
    </svg>
  );
}

export default function Onboarding() {
  const transition = useScreenTransition();
  const completeOnboarding = useAction({ network: "Unable to complete onboarding" });
  const form = useForm({
    workspaceName: { label: "Workspace name", rules: ["required", "max 80"] },
    role: { label: "Role", rules: ["required"] },
  });

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-6 p-6 text-center">
      <WelcomeIllustration />
      <h1 className="cn-font-heading text-2xl font-semibold text-balance">Plan your work visually</h1>
      <p className="text-muted-foreground max-w-xs text-pretty">Create shared UI documents before implementation</p>
      <form
        className="w-full max-w-xs text-left"
        {...form.submit(() => completeOnboarding.run(() => transition("Home")), completeOnboarding.clear)}
      >
        <FieldGroup>
          {completeOnboarding.alert}
          <FormField form={form} name="workspaceName">
            {({ input }) => <Input {...input} autoComplete="organization" />}
          </FormField>
          <FormField form={form} name="role">
            {(field) => <SelectControl field={field} options={["Designer", "Developer", "Product manager"]} />}
          </FormField>
          <Button type="submit">Continue</Button>
        </FieldGroup>
      </form>
      <TransitionLink to="Home">Skip for now</TransitionLink>
    </div>
  );
}
