import { useState } from "react";
import { CheckboxField } from "../lib/controls";
import { Button } from "../ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "../ui/sheet";

export const word = "Scroll vertical";
export const extraData = true;

const choices = [
  "In stock",
  "On sale",
  "Free delivery",
  "Rated 4 or more",
  "New arrivals",
  "Pickup today",
  "Gift wrapping",
  "Made locally",
  "Recycled materials",
  "Two-year warranty",
  "Free returns",
  "Bundle deals",
];

export default function FilterDrawer() {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [status, setStatus] = useState("");

  const toggle = (choice: string, checked: boolean) =>
    setChosen((last) => {
      const next = new Set(last);
      if (checked) next.add(choice);
      else next.delete(choice);
      return next;
    });

  const apply = () => {
    const names = choices.filter((choice) => chosen.has(choice));
    setStatus(names.length > 0 ? `Filters applied: ${names.join(", ")}` : "No filters applied");
    setOpen(false);
  };

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-4 text-center">
      <h1 className="sr-only">Filter Drawer</h1>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger render={<Button variant="outline" />}>Filters</SheetTrigger>
        <SheetContent side="bottom" className="mx-auto max-h-[85dvh] max-w-lg gap-0">
          <SheetHeader>
            <SheetTitle>Edit filters</SheetTitle>
            <SheetDescription>Choose what to see.</SheetDescription>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto border-y p-4">
            {choices.map((choice) => (
              <CheckboxField
                key={choice}
                label={choice}
                checked={chosen.has(choice)}
                onCheckedChange={(checked) => toggle(choice, checked)}
                className="shrink-0"
              />
            ))}
          </div>
          <div className="p-4">
            <Button className="w-full" onClick={apply}>
              Apply
            </Button>
          </div>
        </SheetContent>
      </Sheet>
      <p role="status" className="text-muted-foreground text-pretty empty:sr-only">
        {status}
      </p>
    </div>
  );
}
