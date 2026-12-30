import { useAction } from "../lib/action";
import { FormField, useForm } from "../lib/form";
import { TransitionLink } from "../lib/link";
import { useScreenTransition } from "../lib/mount";
import { Button } from "../ui/button";
import { FieldGroup } from "../ui/field";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";

export const word = "number";

export default function CreateProduct() {
  const transition = useScreenTransition();
  const createProduct = useAction({
    duplicatedSku: "A product with this SKU already exists",
    network: "Unable to save product",
  });
  const form = useForm({
    productName: { label: "Product name", rules: ["required", "max 120"] },
    sku: { label: "SKU", rules: ["required"] },
    price: { label: "Price", type: "number", rules: ["required", "min 0"] },
    description: { label: "Description", rules: ["max 1000"] },
    inventoryQuantity: { label: "Inventory quantity", type: "number", rules: ["min 0"] },
  });

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4 p-4">
      <h1 className="cn-font-heading text-2xl font-semibold text-balance">Create Product</h1>
      <form {...form.submit(() => createProduct.run(() => transition("Product Detail")), createProduct.clear)}>
        <FieldGroup>
          {createProduct.alert}
          <FormField form={form} name="productName">
            {({ input }) => <Input {...input} autoComplete="off" />}
          </FormField>
          <FormField form={form} name="sku">
            {({ input }) => <Input {...input} autoComplete="off" autoCapitalize="characters" spellCheck={false} />}
          </FormField>
          <FormField form={form} name="price">
            {({ input }) => <Input {...input} autoComplete="off" inputMode="decimal" step="any" />}
          </FormField>
          <FormField form={form} name="description">
            {({ input }) => <Textarea {...input} />}
          </FormField>
          <FormField form={form} name="inventoryQuantity">
            {({ input }) => <Input {...input} autoComplete="off" inputMode="numeric" />}
          </FormField>
          <Button type="submit">Save Product</Button>
        </FieldGroup>
      </form>
      <div className="-ml-2.5 self-start">
        <TransitionLink to="Product Catalog">Cancel</TransitionLink>
      </div>
    </div>
  );
}
