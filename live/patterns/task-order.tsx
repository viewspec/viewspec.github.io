import { GripVerticalIcon } from "lucide-react";
import { useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";

export const word = "is dragged";

const samples = [
  { title: "Write the release notes for the next version", due: "Today" },
  { title: "Call the printer", due: "Friday" },
];

export default function TaskOrder() {
  const [{ tasks, moved }, setOrder] = useState({ tasks: samples, moved: "" });
  const list = useRef<HTMLUListElement>(null);
  const hint = useId();

  const move = (title: string, to: number) => {
    setOrder((last) => {
      const task = last.tasks.find((entry) => entry.title === title);
      const next = last.tasks.filter((entry) => entry !== task);
      if (!task || to < 0 || to > next.length || last.tasks[to] === task) return last;
      next.splice(to, 0, task);
      return { tasks: next, moved: `${title} moved to position ${to + 1} of ${next.length}.` };
    });
  };

  const drag = (title: string) => (start: ReactPointerEvent) => {
    if (start.button !== 0) return;
    const end = new AbortController();
    const { signal } = end;
    window.addEventListener(
      "pointermove",
      (event) => {
        const others = [...(list.current?.children ?? [])].filter((row) => row.getAttribute("data-title") !== title);
        const to = others.filter((row) => {
          const { top, height } = row.getBoundingClientRect();
          return event.clientY > top + height / 2;
        }).length;
        move(title, to);
      },
      { signal },
    );
    window.addEventListener("pointerup", () => end.abort(), { signal });
    window.addEventListener("pointercancel", () => end.abort(), { signal });
  };

  return (
    <div className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center p-4">
      <h1 className="sr-only">Task Order</h1>
      <Card size="sm">
        <CardContent>
          <ul ref={list} aria-label="Tasks" className="flex flex-col gap-1">
            {tasks.map(({ title, due }, index) => (
              <li key={title} data-title={title} className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Move"
                  aria-describedby={`${hint}${due} ${hint}`}
                  className="cursor-grab touch-none active:cursor-grabbing"
                  onPointerDown={drag(title)}
                  onKeyDown={(event) => {
                    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
                    if (step === undefined) return;
                    event.preventDefault();
                    move(title, index + step);
                  }}
                >
                  <GripVerticalIcon />
                </Button>
                <span id={`${hint}${due}`} className="min-w-0 flex-1 truncate">
                  {title}
                </span>
                <Badge variant="secondary">{due}</Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <p id={hint} className="sr-only">
        Press the up or down arrow key to move the task.
      </p>
      <p role="status" className="sr-only">
        {moved}
      </p>
    </div>
  );
}
