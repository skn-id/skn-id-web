import { useSkin } from "../state";
const links = [
  [
    "home",
    "Home",
    "M3 10.5 10.5 4a2.3 2.3 0 0 1 3 0l7.5 6.5V18a3 3 0 0 1-3 3h-3v-6a3 3 0 0 0-6 0v6H6a3 3 0 0 1-3-3Z",
  ],
  [
    "skin",
    "SKN ID",
    "M3 12a9 9 0 0 1 18 0v1.5 M3 15.5v-1 M6 18c1-2 0-5.5 1-8a5.5 5.5 0 0 1 10.5 2c0 3.5-.3 6.3-1.3 8 M9 20.5c1.2-3 .8-6.5 1-8.5a2 2 0 0 1 4 0c0 3.7-.3 7-1.4 9.5 M20.7 16.7l-.4 1.6",
  ],
  [
    "routine",
    "Routine",
    "M5 5h14a2 2 0 0 1 2 2v11a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a2 2 0 0 1 2-2Z M8 2.75v4.5 M16 2.75v4.5 M8 14l2.7 2.7L16 11.4",
  ],
];
export function Navigation() {
  const { route } = useSkin();
  const active =
    route === "review" ||
    route === "doctor" ||
    route === "saved" ||
    route.startsWith("product")
      ? "skin"
      : route;
  return (
    <nav aria-label="Main">
      {links.map(([path, label, d]) => (
        <a
          key={path}
          href={"#" + path}
          aria-current={path === active ? "page" : undefined}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={d} />
          </svg>
          {label}
        </a>
      ))}
    </nav>
  );
}
