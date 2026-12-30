import { ArrowUpIcon, PlusIcon } from "lucide-react";
import { useRef, useState } from "react";
import { useAction } from "../lib/action";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "../ui/input-group";

export const word = "lines=1-6";

export default function MessageComposer() {
  const [message, setMessage] = useState("");
  const send = useAction({ network: "Your message was not sent. Try again." });
  const field = useRef<HTMLTextAreaElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const hasMessage = message.trim() !== "";

  return (
    <form
      className="mx-auto flex min-h-full w-full max-w-xl flex-col justify-end gap-3 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!hasMessage) return;
        send.run(() => {
          setMessage("");
          field.current?.focus();
        });
      }}
    >
      <h1 className="sr-only">Message Composer</h1>
      {send.alert}
      <InputGroup>
        <InputGroupTextarea
          ref={field}
          rows={1}
          aria-label="Message"
          placeholder="Ask anything"
          autoComplete="off"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          className="max-h-[calc(6lh+1rem)] min-h-0"
        />
        <InputGroupAddon align="block-end" className="justify-between">
          <InputGroupButton size="icon-sm" aria-label="Add files" onClick={() => files.current?.click()}>
            <PlusIcon />
          </InputGroupButton>
          <InputGroupButton type="submit" variant="default" size="icon-sm" aria-label="Send" disabled={!hasMessage}>
            <ArrowUpIcon />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <input ref={files} type="file" multiple hidden />
    </form>
  );
}
