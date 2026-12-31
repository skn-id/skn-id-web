import { guidance } from "../data/sources";
export function Guidance() {
  return (
    <details className="guidanceIndia">
      <summary>Guidance and sources</summary>
      <p>
        Skin needs can change with the season. If you notice dryness in cooler
        weather or irritation on humid or polluted days, mention it in your
        notes. These changes alone don’t establish a cause.
      </p>
      <p>
        Sun exposure matters across skin tones. If you spend time outdoors,
        follow your sunscreen label and reapply after sweating or swimming.
      </p>
      <p>
        These resources provide general information. The preliminary plan has not
        been clinically validated.
      </p>
      {guidance.map(([name, url]) => (
        <a
          className="link"
          key={url}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {name}
        </a>
      ))}
    </details>
  );
}
