import { indiaHour } from "../../domain/india";
import { personalIdTitle } from "../brand/personal";
import { ArrowLeft, Heart } from "lucide-react";
import { useSkin } from "../state";
import { products, dateLabel } from "../data/mock";
import { Grid, Recommendations } from "../components/Products";
import { Routine, CheckIn } from "./Routine";
export function Home() {
  const { user, pending, now, review } = useSkin();
  const time = indiaHour(now);
  return (
    <>
      <div className="greeting">
        <h1>
          Good {time < 12 ? "morning" : time < 17 ? "afternoon" : "evening"},{" "}
          {user?.name.split(" ")[0]}
        </h1>
        <p>{dateLabel(now)}</p>
      </div>
      <div className="feature">
        <a className="hero" href="#skin">
          <h2>{personalIdTitle(user?.name)}</h2>
          <span className="reviewed">
            {pending ? (
              review.status === "Information requested" ? (
                "More information needed"
              ) : (
                "Dermatologist review pending"
              )
            ) : (
              <>Simulated review complete</>
            )}
          </span>
          <span className="primary">
            {pending ? "Preliminary picks" : "View report"}{" "}
          </span>
        </a>
        <Routine preview />
      </div>
      <Recommendations />
      <CheckIn />
    </>
  );
}
export function Saved() {
  const { saved, previous } = useSkin();
  return (
    <>
      <a
        className="link back"
        href={previous === "profile" ? "#profile" : "#skin"}
      >
        <ArrowLeft size={18} />
        {previous === "profile" ? "Profile" : "skn id"}
      </a>
      <h1>Saved products</h1>
      {saved.length ? (
        <Grid items={saved.map((id) => products[id]).filter(Boolean)} />
      ) : (
        <div className="emptySaved">
          <Heart size={38} />
          <h2>Keep your favourites here</h2>
          <p>Tap a product’s heart to save it here.</p>
          <a className="primary" href="#products">
            Explore your picks
          </a>
        </div>
      )}
    </>
  );
}
