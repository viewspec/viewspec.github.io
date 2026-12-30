import { useRef, useState } from "react";
import { useAction } from "../lib/action";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";

export const word = "Layer";
export const extraData = true;

const activity = [
  "Order #1042 shipped",
  "Inventory threshold reached",
  "Order #1041 packed",
  "Refund issued for order #1037",
  "Supplier delivery received",
  "Order #1040 delivered",
  "Price list updated",
  "Order #1039 returned",
  "Stock count completed",
  "Order #1038 delivered",
];

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}

export default function OperationsDashboard() {
  const acknowledgeAlert = useAction({ network: "Unable to acknowledge alert" });
  const [acknowledged, setAcknowledged] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  return (
    <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col gap-6 p-4">
      <h1 ref={heading} tabIndex={-1} className="cn-font-heading text-2xl font-semibold text-balance outline-none">
        Operations Dashboard
      </h1>
      <div className="grid grid-cols-2 gap-4 min-[35rem]:grid-cols-4">
        <Metric label="Revenue" value="$42,800" />
        <Metric label="Orders" value="1,284" />
        <Metric label="Fulfillment" value="96%" />
        <Metric label="Open Alerts" value={acknowledged ? "6" : "7"} />
      </div>
      {!acknowledged && (
        <Card size="sm" className="ring-destructive/50 shadow-md">
          <CardContent className="flex flex-col gap-3">
            {acknowledgeAlert.alert}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-destructive font-medium">Critical alert</p>
              <Button
                variant="outline"
                onClick={() =>
                  acknowledgeAlert.run(() => {
                    setAcknowledged(true);
                    heading.current?.focus();
                  })
                }
              >
                Acknowledge Alert
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      <p role="status" className="sr-only">
        {acknowledged && "Alert acknowledged"}
      </p>
      <section className="flex flex-col gap-2">
        <h2 id="activity" className="cn-font-heading font-semibold">
          Recent activity
        </h2>
        <div role="region" aria-labelledby="activity" tabIndex={0} className="max-h-48 overflow-y-auto rounded-xl border">
          <ul aria-labelledby="activity" className="divide-y">
            {activity.map((item) => (
              <li key={item} className="px-3 py-2">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
