import type { ReactNode } from "react";
import { buttonVariants } from "../ui/button";
import { useScreenTransition } from "./mount";

/** A `.vl` `Link` that leads to another screen. */
export function TransitionLink({ to, children }: { to: string; children: ReactNode }) {
  const transition = useScreenTransition();
  return (
    <a
      href="#"
      className={buttonVariants({ variant: "link", className: "underline" })}
      onClick={(event) => {
        event.preventDefault();
        transition(to);
      }}
    >
      {children}
    </a>
  );
}
