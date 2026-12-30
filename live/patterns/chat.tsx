import { ArrowDownIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "../ui/button";

export const word = "follow=end";
export const extraData = true;

const older = [
  [
    "Hello, is anyone there?",
    "Yes, hello. How can I help?",
    "I have a question about my speaker.",
    "Of course. Which model is it?",
    "The small round one.",
    "Thanks. What is happening with it?",
  ],
  [
    "It stopped playing this morning.",
    "Is it charged?",
    "It was on the charger all night.",
    "Does the light come on?",
    "It stays off.",
    "Then a reset should help.",
  ],
];
const samples = [
  "How do I reset it?",
  "Press and hold the button for five seconds.",
  "The light blinks now.",
  "Good. Let go, and it starts again.",
];
const incoming = ["It works. Thank you!", "Glad to hear it.", "Is there anything else I can help with?"];

const keyed = (texts: string[], from: number) => texts.map((text, index) => ({ id: from + index, text }));
const fromEnd = (node: HTMLElement) => node.scrollHeight - node.clientHeight - node.scrollTop;

export default function Chat() {
  const [messages, setMessages] = useState(() => keyed([...older[1], ...samples], 0));
  const [away, setAway] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const heightBefore = useRef<number>(undefined);
  const loaded = useRef(false);

  useLayoutEffect(() => {
    const node = scroller.current;
    if (!node) return;
    if (heightBefore.current !== undefined) node.scrollTop += node.scrollHeight - heightBefore.current;
    else if (follow.current) node.scrollTop = node.scrollHeight;
    heightBefore.current = undefined;
  }, [messages]);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    let sent = 0;
    let timer: number | undefined;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      timer = window.setInterval(() => {
        const next = { id: 100 + sent, text: incoming[sent] };
        sent += 1;
        if (sent === incoming.length) clearInterval(timer);
        follow.current = fromEnd(node) <= 2;
        setMessages((last) => [...last, next]);
      }, 4000);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, []);

  const onScroll = () => {
    const node = scroller.current;
    if (!node) return;
    setAway(fromEnd(node) > 2);
    if (node.scrollTop < 40 && !loaded.current) {
      loaded.current = true;
      heightBefore.current = node.scrollHeight;
      setMessages((last) => [...keyed(older[0], -older[0].length), ...last]);
    }
  };

  const toLast = () => {
    const node = scroller.current;
    if (!node) return;
    node.focus({ preventScroll: true });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollTo({ top: node.scrollHeight, behavior: reduced ? "instant" : "smooth" });
  };

  return (
    <div className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center p-4">
      <h1 className="sr-only">Chat</h1>
      <div className="relative rounded-xl border">
        <div
          ref={scroller}
          tabIndex={0}
          role="group"
          aria-label="Conversation"
          onScroll={onScroll}
          className="focus-visible:ring-ring/50 h-96 max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl outline-none [overflow-anchor:none] focus-visible:ring-3"
        >
          <ul aria-label="Messages" aria-live="polite" aria-relevant="additions" className="flex flex-col gap-2 p-3">
            {messages.map(({ id, text }) => (
              <li key={id} className="bg-muted w-fit max-w-[85%] rounded-2xl px-3 py-2 text-pretty">
                {text}
              </li>
            ))}
          </ul>
        </div>
        {away && (
          <Button
            variant="outline"
            className="bg-background dark:bg-background absolute bottom-3 left-1/2 -translate-x-1/2 shadow-md"
            onClick={toLast}
          >
            <ArrowDownIcon data-icon="inline-start" />
            Latest messages
          </Button>
        )}
      </div>
    </div>
  );
}
