import { CircleCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useSkin } from "../state";
import { retry, useStorageIssue } from "../data/storage";
export function Feedback() {
  const { notice, flash, panel } = useSkin();
  const [paused, pause] = useState(false);
  const issue = useStorageIssue();
  useEffect(() => pause(false), [panel, notice]);
  useEffect(() => {
    if (!notice || paused || panel || issue) return;
    const timeout = setTimeout(() => flash(null), notice.action ? 6500 : 2800);
    return () => clearTimeout(timeout);
  }, [notice, paused, panel, issue, flash]);
  return (
    <>
      {issue && (
        <div className="storageAlert" role="alert">
          {issue === "read" ? (
            "Some saved information is unavailable. Check site permissions before reloading."
          ) : (
            <>
              Changes are only in this tab. Free up space before leaving.
              <button onClick={retry}>Retry</button>
            </>
          )}
        </div>
      )}
      <div role="status" aria-live="polite" aria-atomic="true">
        {!issue && notice && !panel && (
          <div
            className="toast"
            key={notice.text}
            onMouseEnter={() => pause(true)}
            onMouseLeave={() => pause(false)}
            onFocus={() => pause(true)}
            onBlur={() => pause(false)}
          >
            {notice.success && (
              <CircleCheck
                size={18}
                className="successMark"
                aria-hidden="true"
              />
            )}
            {notice.text}
            {notice.action && (
              <button
                onClick={() => {
                  pause(false);
                  flash(null);
                  notice.action?.();
                }}
              >
                {notice.label || "Undo"}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}
