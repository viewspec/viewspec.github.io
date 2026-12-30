import { TransitionLink } from "../lib/link";

export const word = "pin=top";
export const extraData = true;

const groups = [
  ["A", "Alice", "Andrew", "Amara", "Arjun"],
  ["B", "Bora", "Brian", "Beatriz", "Bilal"],
  ["C", "Carmen", "Chidi", "Clara"],
  ["D", "Daniel", "Dina", "Diego"],
  ["E", "Elena", "Emeka", "Erik"],
  ["F", "Farah", "Felix", "Fiona"],
  ["G", "Grace", "Gustav"],
  ["H", "Hana", "Hugo", "Hyun"],
];

export default function Contacts() {
  return (
    <div className="h-full overflow-y-auto">
      <h1 className="sr-only">Contacts</h1>
      {groups.map(([letter, ...names]) => (
        <ul key={letter} className="pb-2">
          <li className="bg-background sticky top-0 border-b px-4 py-2 text-lg font-semibold">{letter}</li>
          {names.map((name) => (
            <li key={name} className="px-1.5 py-1">
              <TransitionLink to="Contact">{name}</TransitionLink>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
