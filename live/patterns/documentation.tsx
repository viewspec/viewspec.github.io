import { useRef, useState } from "react";
import { TransitionLink } from "../lib/link";
import { buttonVariants } from "../ui/button";

export const word = "comes into view";
export const extraData = true;

const sections = [
  {
    name: "Install",
    paragraphs: [
      "Run the installer and follow its steps.",
      "The installer checks your system first. It tells you what is missing and stops before it changes anything.",
      "Choose a folder for the program. The default folder works for most people, and you can move it later.",
      "When the installer finishes, open a new terminal window so it picks up the new command.",
      "Check the installation by asking for the version. A version number means everything is in place.",
      "To update, run the installer again. Your settings stay as they are.",
    ],
  },
  {
    name: "Configure",
    paragraphs: [
      "Open the settings file and choose a language.",
      "The settings file is plain text. Each line holds one setting and its value.",
      "Set the theme to follow your system, or pick light or dark yourself.",
      "Choose where backups go. A folder on another disk is safer than one next to your files.",
      "Turn on automatic updates if you want new versions as soon as they are ready.",
      "Save the file and start the program again to apply your changes.",
    ],
  },
];

export default function Documentation() {
  const [current, setCurrent] = useState("Install");
  const content = useRef<HTMLDivElement>(null);
  const refs = useRef<Record<string, HTMLElement | null>>({});

  const mark = () => {
    const column = content.current;
    const configure = refs.current.Configure;
    if (!column || !configure) return;
    const atEnd = column.scrollTop > 0 && column.scrollHeight - column.clientHeight - column.scrollTop <= 2;
    const reached = configure.getBoundingClientRect().top - column.getBoundingClientRect().top <= column.clientHeight / 3;
    setCurrent(atEnd || reached ? "Configure" : "Install");
  };

  return (
    <div className="flex h-full gap-6 overflow-x-auto">
      <h1 className="sr-only">Documentation</h1>
      <div className="w-40 shrink-0 overflow-y-auto p-4">
        <h2 id="guides" className="mb-2 text-sm font-semibold">
          Guides
        </h2>
        <ul aria-labelledby="guides">
          {["Getting started", "Settings"].map((name) => (
            <li key={name} className="-ml-2.5">
              <TransitionLink to={name}>{name}</TransitionLink>
            </li>
          ))}
        </ul>
      </div>
      <div
        ref={content}
        tabIndex={0}
        role="group"
        aria-label="Article"
        onScroll={mark}
        className="focus-visible:ring-ring/50 min-w-64 flex-1 overflow-y-auto py-4 outline-none focus-visible:ring-3 focus-visible:ring-inset motion-safe:scroll-smooth"
      >
        {sections.map(({ name, paragraphs }) => (
          <section
            key={name}
            ref={(node) => {
              refs.current[name] = node;
            }}
            aria-labelledby={name}
            className="flex max-w-prose flex-col gap-3 px-1 pb-8"
          >
            <h2 id={name} className="cn-font-heading text-xl font-semibold">
              {name}
            </h2>
            {paragraphs.map((text) => (
              <p key={text} className="leading-relaxed text-pretty">
                {text}
              </p>
            ))}
          </section>
        ))}
      </div>
      <div className="w-40 shrink-0 overflow-y-auto p-4">
        <h2 id="on-this-page" className="mb-2 text-sm font-semibold">
          On this page
        </h2>
        <ul aria-labelledby="on-this-page">
          {sections.map(({ name }) => (
            <li key={name} className="-ml-2.5">
              <a
                href={`#${name}`}
                aria-current={current === name ? "location" : undefined}
                className={buttonVariants({ variant: "link", className: "aria-[current]:font-semibold aria-[current]:underline" })}
                onClick={(event) => {
                  event.preventDefault();
                  setCurrent(name);
                  const column = content.current;
                  const section = refs.current[name];
                  if (!column || !section) return;
                  column.scrollTo({ top: column.scrollTop + section.getBoundingClientRect().top - column.getBoundingClientRect().top });
                  const row = column.parentElement;
                  if (row) row.scrollLeft = Math.min(row.scrollLeft, row.scrollLeft + column.getBoundingClientRect().left - row.getBoundingClientRect().left);
                }}
              >
                {name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
