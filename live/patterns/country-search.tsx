import { SearchIcon, XIcon } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "../ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "../ui/input-group";

export const word = "width=anchor";
export const extraData = true;

const countries = [
  "Argentina", "Australia", "Austria", "Belgium", "Brazil", "Canada", "Chile", "China", "Colombia", "Denmark",
  "Egypt", "Finland", "France", "Germany", "Ghana", "Greece", "India", "Indonesia", "Ireland", "Italy", "Japan",
  "Kazakhstan", "Kenya", "Kiribati", "Korea", "Kosovo", "Kuwait", "Kyrgyzstan", "Malaysia", "Mexico", "Morocco",
  "Netherlands", "New Zealand", "Nigeria", "Norway", "Peru", "Poland", "Portugal", "Spain", "Sweden",
  "Switzerland", "Thailand", "Turkey", "Ukraine", "Vietnam",
];

export default function CountrySearch() {
  const [country, setCountry] = useState("");
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const found = countries.filter((name) => name.toLowerCase().includes(country.trim().toLowerCase()));

  const pick = (name: string) => {
    setCountry(name);
    setOpen(false);
    input.current?.focus();
  };

  return (
    <div className="mx-auto w-full max-w-sm p-4">
      <h1 className="sr-only">Country Search</h1>
      <label htmlFor="country" className="mb-2 block text-sm font-medium">
        Country
      </label>
      <div
        className="relative"
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !open) return;
          event.preventDefault();
          setOpen(false);
          input.current?.focus();
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}
      >
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            ref={input}
            id="country"
            value={country}
            placeholder="Type a country"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => {
              setCountry(event.target.value);
              setOpen(true);
            }}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-xs" aria-label="Clear" onClick={() => pick("")}>
              <XIcon />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        {open && (
          <div
            role="dialog"
            aria-label="Countries"
            tabIndex={-1}
            className="bg-popover text-popover-foreground ring-foreground/10 absolute inset-x-0 top-full z-10 mt-1 rounded-lg shadow-md ring-1 outline-none"
          >
            <div className="max-h-56 overflow-y-auto p-1">
              {found.length > 0 && (
                <ul aria-label="Results">
                  {found.map((name) => (
                    <li key={name}>
                      <Button variant="ghost" className="w-full justify-start" onClick={() => pick(name)}>
                        {name}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <p role="status" className="text-muted-foreground p-2 text-sm empty:sr-only">
                {found.length === 0 && "No country found."}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
