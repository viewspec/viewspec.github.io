import { useState, useSyncExternalStore } from "react";
import { useAction } from "../lib/action";
import { SelectControl } from "../lib/controls";
import { FormField, useForm } from "../lib/form";
import { useScreenTransition } from "../lib/mount";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { FieldGroup } from "../ui/field";
import { Input } from "../ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";

export const word = "Table";

const orders = [
  { number: "#1042", customer: "Mina Park", status: "Open", total: "$84.00" },
  { number: "#1041", customer: "Jonas Weber", status: "Shipped", total: "$132.50" },
];

type Order = (typeof orders)[number];

const wideQuery = window.matchMedia("(min-width: 720px)");

const watchWidth = (onChange: () => void) => {
  wideQuery.addEventListener("change", onChange);
  return () => wideQuery.removeEventListener("change", onChange);
};

function download(listed: readonly Order[]) {
  const lines = [
    ["Order", "Customer", "Status", "Total"],
    ...listed.map((order) => [order.number, order.customer, order.status, order.total]),
  ];
  const url = URL.createObjectURL(new Blob([lines.map((line) => line.join(",")).join("\r\n")], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "orders.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function StatusBadge({ status }: { status: string }) {
  return <Badge variant={status === "Open" ? "default" : "secondary"}>{status}</Badge>;
}

function ViewOrder({ number }: { number: string }) {
  const transition = useScreenTransition();
  return (
    <Button variant="outline" size="sm" aria-describedby={`order-${number}`} onClick={() => transition("Order Detail")}>
      View order
    </Button>
  );
}

export default function Orders() {
  const wide = useSyncExternalStore(watchWidth, () => wideQuery.matches);
  const applyFilters = useAction({ network: "Unable to load orders" });
  const form = useForm(
    {
      search: { label: "Search orders" },
      status: { label: "Status" },
    },
    { status: "All" },
  );
  const [applied, setApplied] = useState({ search: "", status: "" });
  const [filtering, setFiltering] = useState(false);
  if (wide && filtering) setFiltering(false);
  const search = applied.search.trim().toLowerCase();
  const listed = orders.filter(
    (order) =>
      `${order.number} ${order.customer}`.toLowerCase().includes(search) &&
      ["", "All", order.status].includes(applied.status),
  );

  const filters = (
    <form
      {...form.submit((values) =>
        applyFilters.run(() => {
          setApplied(values);
          setFiltering(false);
        }),
      )}
    >
      <FieldGroup>
        {applyFilters.alert}
        <FormField form={form} name="search">
          {({ input }) => <Input {...input} autoComplete="off" />}
        </FormField>
        <FormField form={form} name="status">
          {(field) => <SelectControl field={field} options={["All", "Open", "Shipped"]} />}
        </FormField>
        <Button type="submit" className="w-full">
          Apply filters
        </Button>
      </FieldGroup>
    </form>
  );
  const empty = (
    <p role="status" className="text-muted-foreground empty:sr-only">
      {listed.length === 0 && "No orders match these filters"}
    </p>
  );
  const heading = <h1 className="cn-font-heading text-2xl font-semibold">Orders</h1>;

  if (wide) {
    return (
      <div className="flex min-h-full flex-col gap-6 p-6">
        <div className="flex items-center justify-between gap-4">
          {heading}
          <Button variant="outline" disabled={listed.length === 0} onClick={() => download(listed)}>
            Export
          </Button>
        </div>
        <div className="flex items-start gap-6">
          <div className="w-48 shrink-0">{filters}</div>
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            {empty}
            <Table aria-label="Recent orders">
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableCell />
                </TableRow>
              </TableHeader>
              <TableBody>
                {listed.map((order) => (
                  <TableRow key={order.number}>
                    <TableCell id={`order-${order.number}`}>{order.number}</TableCell>
                    <TableCell>{order.customer}</TableCell>
                    <TableCell>
                      <StatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{order.total}</TableCell>
                    <TableCell className="text-right">
                      <ViewOrder number={order.number} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-4">
        {heading}
        <Button variant="outline" aria-haspopup="dialog" onClick={() => setFiltering(true)}>
          Filters
        </Button>
      </div>
      {empty}
      <div className="min-h-0 flex-1 overflow-y-auto p-px">
        <ul aria-label="Recent orders" className="flex flex-col gap-3">
          {listed.map((order) => (
            <li key={order.number}>
              <Card size="sm">
                <CardContent className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <span id={`order-${order.number}`} className="font-medium tabular-nums">
                      {order.number}
                    </span>
                    <StatusBadge status={order.status} />
                  </div>
                  <p>{order.customer}</p>
                  <div className="flex items-center justify-between gap-3">
                    <span className="tabular-nums">{order.total}</span>
                    <ViewOrder number={order.number} />
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </div>
      <Sheet open={filtering} onOpenChange={setFiltering}>
        <SheetContent side="bottom" className="max-h-dvh overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-4">{filters}</div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
