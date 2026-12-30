import { createContext, useContext, useEffect, useRef, useState, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../ui/button";

const Transition = createContext<(screen: string) => void>(() => {});

/** The `.vsp` line `transition "X"`: replaces the screen with the "Next screen: X" page, which has Back. */
export const useScreenTransition = () => useContext(Transition);

function App({ Screen }: { Screen: ComponentType }) {
  const [next, setNext] = useState<string>();
  const Page = window.self === window.top ? "main" : "div";
  const page = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const go = (screen: string | undefined) => {
    moved.current = true;
    setNext(screen);
  };
  useEffect(() => {
    if (moved.current) (next === undefined ? page : heading).current?.focus();
  }, [next]);
  return (
    <Transition value={go}>
      <Page ref={page} tabIndex={-1} className="h-dvh overflow-y-auto outline-none">
        {next === undefined ? (
          <Screen />
        ) : (
          <div className="flex min-h-full flex-col items-center justify-center gap-4 p-4 text-center">
            <h1 ref={heading} tabIndex={-1} className="cn-font-heading text-xl font-semibold text-balance outline-none">
              Next screen: {next}
            </h1>
            <Button variant="outline" onClick={() => go(undefined)}>
              Back
            </Button>
          </div>
        )}
      </Page>
    </Transition>
  );
}

/** Renders a live screen into the page. The build calls it for every `live/<group>/<name>.tsx`. */
export function mount(Screen: ComponentType) {
  const root = document.getElementById("root");
  if (root) createRoot(root).render(<App Screen={Screen} />);
}
