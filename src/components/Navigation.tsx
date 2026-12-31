import { useSkin } from "../state";
const links = [
  [
    "home",
    "home",
    "M3 10.5 10.5 4a2.3 2.3 0 0 1 3 0l7.5 6.5V18a3 3 0 0 1-3 3h-3v-6a3 3 0 0 0-6 0v6H6a3 3 0 0 1-3-3Z",
  ],
  ["skin", "skn id", ""],
  [
    "routine",
    "routine",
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
          onClick={() => {
            document.querySelector("main")?.scrollTo({ top: 0, left: 0, behavior: "instant" });
            window.scrollTo({ top: 0, left: 0, behavior: "instant" });
          }}
          aria-current={path === active ? "page" : undefined}
        >
          {path === "skin" ? (
            <span className="navBrand" aria-hidden="true" />
          ) : (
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
          )}
          {label}
        </a>
      ))}
    </nav>
  );
}
