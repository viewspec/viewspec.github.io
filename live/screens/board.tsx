import { useId, useState } from "react";
import { useAction } from "../lib/action";
import { FormField, useForm } from "../lib/form";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { FieldGroup } from "../ui/field";
import { Input } from "../ui/input";

export const word = "horizontal";

interface Task {
  title: string;
  assignee?: string;
}

function Column({ name, tasks }: { name: string; tasks: readonly Task[] }) {
  const id = useId();
  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-2">
        <h2 id={id} className="cn-font-heading font-semibold">
          {name}
        </h2>
        <ul aria-labelledby={id} className="flex flex-col gap-2">
          {tasks.map((task, index) => (
            <li key={index} className="rounded-lg border p-2 wrap-anywhere">
              <span className="block">{task.title}</span>
              {task.assignee && <span className="text-muted-foreground block text-xs">{task.assignee}</span>}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export default function Board() {
  const addTask = useAction({ network: "Unable to add task" });
  const form = useForm({
    taskTitle: { label: "Task title", rules: ["required", "max 120"] },
    assignee: { label: "Assignee" },
  });
  const [added, setAdded] = useState<Task[]>([]);

  return (
    <div className="flex min-h-full flex-col gap-4 p-4">
      <h1 className="cn-font-heading text-2xl font-semibold text-balance">Project Board</h1>
      <form
        className="w-full max-w-sm"
        {...form.submit((values) =>
          addTask.run(() => {
            setAdded((tasks) => [...tasks, { title: values.taskTitle, assignee: values.assignee }]);
            form.field("taskTitle").set("");
            form.field("assignee").set("");
          }),
          addTask.clear,
        )}
      >
        <FieldGroup>
          {addTask.alert}
          <FormField form={form} name="taskTitle">
            {({ input }) => <Input {...input} autoComplete="off" />}
          </FormField>
          <FormField form={form} name="assignee">
            {({ input }) => <Input {...input} autoComplete="off" />}
          </FormField>
          <Button type="submit" className="self-start">
            Add Task
          </Button>
        </FieldGroup>
      </form>
      <p role="status" className="sr-only">
        {added.length > 0 && `Tasks added to Todo: ${added.length}`}
      </p>
      <div role="region" aria-label="Task columns" tabIndex={0} className="overflow-x-auto p-px">
        <div className="grid min-w-xl grid-cols-3 items-start gap-4">
          <Column name="Todo" tasks={[{ title: "Draft spec" }, { title: "Review examples" }, ...added]} />
          <Column name="Doing" tasks={[{ title: "Implement parser" }]} />
          <Column name="Done" tasks={[{ title: "Create repository" }]} />
        </div>
      </div>
    </div>
  );
}
