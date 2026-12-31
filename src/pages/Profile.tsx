import { indiaZone } from "../../domain/india";
import { Opinions } from "../components/Opinions";
import { ChevronRight, ArrowLeft } from "lucide-react";
import { useSkin, go } from "../state";
import { questions, lines } from "../onboarding/questions";
export function Profile() {
  const { authenticate, user, editSkin, show, signOut, saved, theme } = useSkin();
  const groups: [string, [string, () => void, string?][]][] = [
    ["Account", [["Edit personal details", () => show("personal")]]],
    [
      "Skin information",
      [
        ["Edit skin information", editSkin],
        ["Questionnaire history", () => go("history")],
      ],
    ],
    [
      "Preferences",
      [
        ["Product preferences", () => show("preferences")],
        ["Saved products", () => go("saved"), String(saved.length)],
      ],
    ],
    [
      "Settings",
      [
        [
          "Appearance",
          () => show("appearance"),
          theme === "dark" ? "Dark" : "Light",
        ],
        ["Notification preferences", () => show("settings")],
      ],
    ],
    [
      "Privacy and support",
      [
        ["Data and privacy", () => show("privacy")],
        ["Help and support", () => show("help")],
        ["Terms and Privacy Policy", () => show("terms")],
      ],
    ],
  ];
  return (
    <div className="account">
      <h1>Profile</h1>
      <div className="identity">
        <div className="initials">
          {user?.name
            .split(/\s+/)
            .map((n) => n[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()}
        </div>
        <div>
          <h2>{user?.name}</h2>
          <p>{user?.email}</p>
          {user?.mobile && (
            <p>
              {user.mobile.slice(0, 3)} {user.mobile.slice(3, 8)}{" "}
              {user.mobile.slice(8)}
            </p>
          )}
        </div>
        <button className="outline" onClick={() => show("personal")}>
          Edit profile
        </button>
      </div>
      <div className="groups">
        {groups.map(([title, rows]) => (
          <section key={title}>
            <h3>{title}</h3>
            <div>
              {rows.map(([label, onClick, value]) => (
                <button key={label} onClick={onClick}>
                  {label}
                  <span>{value}</span>
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="accountEnd">
        <button onClick={signOut}>Sign out</button>
        {!authenticate && <button className="danger" onClick={() => show("delete")}>
          Delete account
        </button>}
      </div>
    </div>
  );
}
export function History() {
  const { history, unfinished, start } = useSkin();
  return (
    <div className="account">
      <a className="link back" href="#profile">
        <ArrowLeft size={18} />
        Profile
      </a>
      <h1>Questionnaire history</h1>
      {unfinished && (
        <button className="primary" onClick={start}>
          Continue questionnaire
        </button>
      )}
      {!history.length && <p>No submissions yet.</p>}
      {history.map((q) => (
        <details key={q.submitted}>
          <summary>
            {new Date(q.submitted!).toLocaleString("en-IN", {
              dateStyle: "long",
              timeZone: indiaZone,
              timeStyle: "short",
            })}{" "}
            IST
          </summary>
          <Opinions stamp={q.submitted!} archive />
          {q.version === 2
            ? questions
                .filter((item) => lines(q, item.id).length)
                .map((item) => (
                  <p key={item.id}>
                    {item.label}
                    <strong>{lines(q, item.id).join(" · ")}</strong>
                  </p>
                ))
            : Object.entries(q.answers).map(([key, v]) => (
                <p key={key}>
                  {key}
                  <strong>{[v].flat().join(", ")}</strong>
                </p>
              ))}
        </details>
      ))}
    </div>
  );
}
