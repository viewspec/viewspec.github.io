import { SearchIcon } from "lucide-react";
import { useRef, useState } from "react";
import { TransitionLink } from "../lib/link";
import { useScreenTransition } from "../lib/mount";
import { Button } from "../ui/button";

export const word = "is scrolled down";
export const extraData = true;

const paragraphs = [
  "Readers scroll down to read and up to find their way.",
  "A header that stays on top takes room from every line. On a small screen that can be a tenth of the page.",
  "Hiding it while reading gives the room back. The words move, and nothing else asks for attention.",
  "Scrolling up is a sign that the reader wants something else: the way home, a search, another article.",
  "So the header returns at once, without making anyone travel to the top of a long page first.",
  "Keyboard users need it too. When focus moves into the header, it has to show itself.",
  "The change should be quick and quiet. A header that bounces draws the eye away from the text.",
  "Small movements of a finger should not make it flicker. It follows the direction of reading.",
  "At the top of the page the header is always there, because that is where people look for it.",
  "Long pages are easier when the interface knows when to step back.",
  "The same idea works for toolbars at the bottom of a screen.",
  "What stays on screen should earn its place.",
];

export default function HidingHeader() {
  const transition = useScreenTransition();
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);

  return (
    <div
      className="h-full overflow-y-auto"
      onScroll={(event) => {
        const top = event.currentTarget.scrollTop;
        setHidden(top > last.current && top > 56);
        last.current = top;
      }}
    >
      <section
        aria-label="Header"
        className={`bg-background sticky top-0 flex items-center justify-between border-b p-2 transition-transform duration-200 ease-out has-focus-visible:translate-y-0 ${hidden ? "-translate-y-full" : ""}`}
      >
        <TransitionLink to="Home">Home</TransitionLink>
        <Button variant="ghost" onClick={() => transition("Search")}>
          <SearchIcon data-icon="inline-start" />
          Search
        </Button>
      </section>
      <section aria-label="Article" className="mx-auto flex max-w-prose flex-col gap-4 p-4">
        <h1 className="cn-font-heading text-xl font-semibold text-balance">Designing for long pages</h1>
        {[0, 1].flatMap((round) =>
          paragraphs.slice(round).map((text) => (
            <p key={`${round}${text}`} className="leading-relaxed text-pretty">
              {text}
            </p>
          )),
        )}
      </section>
    </div>
  );
}
