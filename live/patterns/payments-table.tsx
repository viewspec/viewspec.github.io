import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";

export const word = "pin=top";
export const extraData = true;

const more = [
  "Mina", "Jonas", "Priya", "Omar", "Lucia", "Kofi", "Sofia", "Mateo", "Yuki", "Nadia", "Theo", "Ines", "Ravi",
  "Elsa", "Tariq", "Maya", "Bruno", "Aiko", "Lars", "Zara", "Pedro", "Leila", "Oscar", "Anya", "Femi", "Clara",
  "Hugo", "Nia", "Emil", "Rosa", "Arjun", "Freya", "Malik", "Vera", "Dario", "Selin", "Noor", "Ivan",
];

const payments = [
  { customer: "Ken", status: "Paid", amount: "$316.00" },
  { customer: "Abe", status: "Paid", amount: "$242.00" },
  { customer: "Silas", status: "Failed", amount: "$874.00" },
  { customer: "Carmella", status: "Paid", amount: "$721.00" },
  ...more.map((customer, index) => ({
    customer,
    status: index % 7 === 3 ? "Failed" : "Paid",
    amount: `$${(120 + ((index * 137) % 830)).toFixed(2)}`,
  })),
];

const header = "bg-background sticky top-0 z-10 shadow-[inset_0_-1px_0_var(--border)]";

export default function PaymentsTable() {
  const [count, setCount] = useState(12);

  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col justify-center p-4">
      <h1 className="sr-only">Payments Table</h1>
      <div
        tabIndex={0}
        role="group"
        aria-label="Payments table"
        className="focus-visible:ring-ring/50 max-h-80 overflow-auto rounded-lg border outline-none focus-visible:ring-3 *:data-[slot=table-container]:w-max *:data-[slot=table-container]:min-w-full *:data-[slot=table-container]:overflow-visible *:data-[slot=table-container]:pr-px"
        onScroll={(event) => {
          const { scrollHeight, clientHeight, scrollTop } = event.currentTarget;
          if (scrollTop > 0 && scrollHeight - clientHeight - scrollTop < 2) {
            setCount((last) => Math.min(last + 10, payments.length));
          }
        }}
      >
        <Table aria-label="Payments">
          <TableHeader>
            <TableRow>
              <TableHead className={`${header} left-0 z-20`}>Customer</TableHead>
              <TableHead className={header}>Email</TableHead>
              <TableHead className={header}>Status</TableHead>
              <TableHead className={`${header} text-right`}>Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.slice(0, count).map(({ customer, status, amount }) => (
              <TableRow key={customer}>
                <TableCell className="bg-background sticky left-0 font-medium">{customer}</TableCell>
                <TableCell>{customer.toLowerCase()}@example.com</TableCell>
                <TableCell className={status === "Failed" ? "text-destructive" : undefined}>{status}</TableCell>
                <TableCell className="text-right tabular-nums">{amount}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p role="status" className="sr-only">
        {count} payments shown
      </p>
    </div>
  );
}
