import { useState } from "react";
import { useAction } from "../lib/action";
import { CheckboxField } from "../lib/controls";
import { TransitionLink } from "../lib/link";
import { useScreenTransition } from "../lib/mount";
import { Button } from "../ui/button";
import { FieldGroup } from "../ui/field";

export const word = "cardDeclined";

export default function PaymentError() {
  const transition = useScreenTransition();
  const retryPayment = useAction({
    cardDeclined: "The card was declined",
    network: "Unable to retry payment",
  });
  const [emailReceipt, setEmailReceipt] = useState(false);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="cn-font-heading text-2xl font-semibold text-balance">Payment failed</h1>
      <p className="text-muted-foreground text-pretty">Your card was not charged</p>
      <form
        className="w-full max-w-xs text-left"
        onSubmit={(event) => {
          event.preventDefault();
          retryPayment.run(() => transition("Payment Complete"));
        }}
      >
        <FieldGroup>
          {retryPayment.alert}
          <CheckboxField
            label="Email receipt"
            checked={emailReceipt}
            onCheckedChange={setEmailReceipt}
            className="w-auto self-center"
          />
          <Button type="submit">Retry Payment</Button>
        </FieldGroup>
      </form>
      <div className="flex flex-col items-center">
        <TransitionLink to="Payment Method">Use another payment method</TransitionLink>
        <TransitionLink to="Support">Contact support</TransitionLink>
      </div>
    </div>
  );
}
