import { useState } from "react";
import { Alert, AlertDescription } from "../ui/alert";

/**
 * The failure chosen for the next action: the example page's `#result` select, else `?result=`.
 * An empty string means success.
 */
export function chosenResult(): string {
  const select = window.frameElement?.ownerDocument.querySelector<HTMLSelectElement>("select#result");
  return select?.value ?? new URLSearchParams(location.search).get("result") ?? "";
}

const reveal = (node: HTMLElement | null) => {
  node?.scrollIntoView({ block: "nearest", behavior: "instant" });
};

/**
 * One `.vsp` action. `exceptions` maps each exception name to its `message`.
 * `run(success)` calls `success` unless one of them is chosen; then `alert` holds its message.
 * `clear()` removes that message.
 */
export function useAction(exceptions: Record<string, string> = {}) {
  const [failure, setFailure] = useState<{ message: string; attempt: number }>();
  const run = (success: () => void) => {
    const result = chosenResult();
    const message = Object.hasOwn(exceptions, result) ? exceptions[result] : undefined;
    if (message === undefined) {
      setFailure(undefined);
      success();
    } else {
      setFailure((last) => ({ message, attempt: (last?.attempt ?? 0) + 1 }));
    }
  };
  const alert = failure && (
    <Alert key={failure.attempt} ref={reveal} variant="destructive">
      <AlertDescription>{failure.message}</AlertDescription>
    </Alert>
  );
  const clear = () => setFailure(undefined);
  return { run, clear, alert };
}
