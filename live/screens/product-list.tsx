import { useId, useState } from "react";
import { useAction } from "../lib/action";
import { SelectControl } from "../lib/controls";
import { FormField, useForm } from "../lib/form";
import { useScreenTransition } from "../lib/mount";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { FieldGroup } from "../ui/field";
import { Input } from "../ui/input";

export const word = "Grid";
export const extraData = true;

const products = [
  { name: "Product name", price: "$129.00", category: "Apparel" },
  { name: "Product name", price: "$89.00", category: "Home" },
  { name: "Desk lamp", price: "$45.00", category: "Home" },
  { name: "Wool scarf", price: "$35.00", category: "Apparel" },
  { name: "Headphones", price: "$199.00", category: "Electronics" },
];

function ProductImage() {
  return (
    <svg role="img" aria-label="Product image" viewBox="0 0 160 100" className="bg-muted h-auto w-full rounded-lg">
      <g className="fill-muted-foreground" opacity="0.6">
        <circle cx="58" cy="36" r="9" />
        <path d="M36 76 66 50l18 16 16-20 28 30Z" />
      </g>
    </svg>
  );
}

function ProductCard({ name, price }: { name: string; price: string }) {
  const transition = useScreenTransition();
  const id = useId();
  return (
    <li>
      <Card size="sm" className="h-full">
        <CardContent className="flex flex-1 flex-col gap-2">
          <ProductImage />
          <div id={id} className="flex-1">
            <p className="font-medium">{name}</p>
            <p className="text-muted-foreground tabular-nums">{price}</p>
          </div>
          <Button variant="outline" aria-describedby={id} onClick={() => transition("Product Detail")}>
            View Details
          </Button>
        </CardContent>
      </Card>
    </li>
  );
}

export default function ProductList() {
  const applyFilters = useAction({ network: "Unable to refresh products" });
  const form = useForm({
    searchProducts: { label: "Search products" },
    category: { label: "Category" },
  });
  const [applied, setApplied] = useState({ searchProducts: "", category: "" });
  const search = applied.searchProducts.trim().toLowerCase();
  const shown = products.filter(
    (product) =>
      product.name.toLowerCase().includes(search) && (["", "All", product.category].includes(applied.category)),
  );

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <h1 className="cn-font-heading text-2xl font-semibold text-balance">Products</h1>
      <form className="w-full max-w-sm" {...form.submit((values) => applyFilters.run(() => setApplied(values)))}>
        <FieldGroup>
          {applyFilters.alert}
          <FormField form={form} name="searchProducts">
            {({ input }) => <Input {...input} autoComplete="off" />}
          </FormField>
          <FormField form={form} name="category">
            {(field) => <SelectControl field={field} options={["All", "Apparel", "Home", "Electronics"]} />}
          </FormField>
          <Button type="submit" className="self-start">
            Apply Filters
          </Button>
        </FieldGroup>
      </form>
      <div className="min-h-72 flex-1 overflow-y-auto p-px">
        <p role="status" className="text-muted-foreground empty:sr-only">
          {shown.length === 0 && "No products found"}
        </p>
        <ul className="grid grid-cols-1 gap-4 min-[24rem]:grid-cols-2 min-[35rem]:grid-cols-3">
          {shown.map((product) => (
            <ProductCard key={product.price} name={product.name} price={product.price} />
          ))}
        </ul>
      </div>
    </div>
  );
}
