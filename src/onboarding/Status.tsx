import { useSkin } from "../state";
import { personalIdTitle } from "../brand/personal";
import { dateLabel } from "../data/mock";
import { progress } from "./questions";

export function Completion() {
  const { draft, start } = useSkin(),
    percent = progress(draft);
  return (
    <div className="card completion">
      <h2>Your skin profile is {percent}% complete</h2>
      <progress
        aria-label="Skin profile completion"
        value={percent}
        max={100}
      />
      {percent === 100 && (
        <p>Required answers complete. Review and submit to finish.</p>
      )}
      <button className="primary" onClick={start}>
        Continue questionnaire
      </button>
    </div>
  );
}
export function DraftHome() {
  const { user, route, now } = useSkin();
  return (
    <>
      <div className="greeting">
        <h1>
          {route === "routine"
            ? "My routine"
            : route === "skin"
              ? "My SKN ID"
              : "Welcome, " + user?.name.split(" ")[0]}
        </h1>
        <p>{dateLabel(now)}</p>
      </div>
      <div className="feature draft">
        <div className="hero">
          <h2>{personalIdTitle(user?.name)}</h2>
        </div>
        <Completion />
      </div>
    </>
  );
}
