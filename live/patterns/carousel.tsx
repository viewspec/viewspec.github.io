import { useScreenTransition } from "../lib/mount";
import { Card } from "../ui/card";

export const word = "snap peek";

const photos = [
  { name: "Beach at sunrise", sky: "#f6c99f", ground: "#e8d3a8", art: <><circle cx="160" cy="112" r="28" fill="#f08a4b" /><path d="M0 112h320v30H0z" fill="#4f8fa8" /></> },
  { name: "Harbor at noon", sky: "#a9d6ee", ground: "#3f7f9c", art: <><circle cx="262" cy="34" r="18" fill="#fbe38a" /><path d="M60 126h96l-16 22H76z" fill="#7a4a3a" /><path d="M106 58v62H66zM112 74l34 46h-34z" fill="#fff" /><path d="M200 130h56l-10 14h-36z" fill="#b5493b" /></> },
  { name: "Lighthouse at night", sky: "#1f2a4d", ground: "#10182e", art: <><circle cx="60" cy="38" r="14" fill="#e9e7d2" /><path d="M214 62 0 30v70z" fill="#fbe38a" opacity="0.35" /><path d="m210 70 24 0 10 78h-44z" fill="#e9e7d2" /><path d="M208 54h28v16h-28z" fill="#fbe38a" /><path d="m205 54 17-14 17 14z" fill="#b5493b" /></> },
];

export default function Carousel() {
  const transition = useScreenTransition();
  return (
    <div className="mx-auto flex min-h-full w-full max-w-xl flex-col justify-center">
      <h1 className="sr-only">Photo Carousel</h1>
      <div className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto p-4">
        {photos.map(({ name, sky, ground, art }) => (
          <Card key={name} className="w-[85%] shrink-0 snap-start py-0">
            <button
              type="button"
              className="focus-visible:outline-ring block w-full focus-visible:outline-3 focus-visible:-outline-offset-3"
              onClick={() => transition("Photo")}
            >
              <svg role="img" aria-label={name} viewBox="0 0 320 180" className="h-auto w-full">
                <path d="M0 0h320v180H0z" fill={sky} />
                <path d="M0 138h320v42H0z" fill={ground} />
                {art}
              </svg>
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
}
