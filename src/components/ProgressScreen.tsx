import { useState, type Ref } from "react";
import { formatLongDate, formatPracticed } from "../domain/dates";
import { ratingSummary, trendSeries } from "../domain/metrics";
import type { SessionLog } from "../domain/types";
import { TrendChart } from "./TrendChart";

type ProgressScreenProps = {
  headingRef: Ref<HTMLHeadingElement>;
  sessions: SessionLog[];
  streakLabel: string;
  weekSessions: number;
  weekMinutes: string;
  note: string;
  notice: string;
  onExport: () => void;
};

export function ProgressScreen({
  headingRef,
  sessions,
  streakLabel,
  weekSessions,
  weekMinutes,
  note,
  notice,
  onExport,
}: ProgressScreenProps) {
  const [showAll, setShowAll] = useState(false);
  const newest = [...sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const visible = showAll ? newest : newest.slice(0, 6);
  const sensation = trendSeries(sessions, "sensation");
  const confidence = trendSeries(sessions, "confidence");
  const fatigue = trendSeries(sessions, "fatigue");
  const stiffness = trendSeries(sessions, "spasticity");

  return (
    <>
      <h1 tabIndex={-1} ref={headingRef}>
        Progress
      </h1>
      <p className="lede">A personal log of what you practiced and how it felt. These numbers are your ratings, not a medical score.</p>
      {notice ? (
        <p className="notice" role="status">
          {notice}
        </p>
      ) : null}
      <div className="metrics">
        <article className="metric">
          <h2>Streak</h2>
          <strong>{streakLabel}</strong>
        </article>
        <article className="metric">
          <h2>This week</h2>
          <strong>
            {weekSessions} {weekSessions === 1 ? "session" : "sessions"}
          </strong>
        </article>
        <article className="metric">
          <h2>Minutes logged</h2>
          <strong>{weekMinutes}</strong>
          <p className="hint">In the last 7 days.</p>
        </article>
      </div>
      <p>{note}</p>
      {sessions.length === 0 ? (
        <section className="banner">
          <h2>No sessions yet</h2>
          <p>A short practice is enough to start the log.</p>
          <a className="button primary" href="#/practice">
            Start a practice
          </a>
        </section>
      ) : (
        <>
          <div className="trend-grid">
            <TrendChart label="Sensation" points={sensation} />
            <TrendChart label="Confidence" points={confidence} />
            <TrendChart label="Fatigue" points={fatigue} />
            <TrendChart label="Stiffness" points={stiffness} />
          </div>
          <RatingsTable points={sessions} />
          <div className="row">
            <button type="button" className="primary" onClick={onExport}>
              Export CSV
            </button>
            <a className="button secondary" href="#/practice">
              Practice again
            </a>
          </div>
          <h2>Recent sessions</h2>
          <ul className="session-list">
            {visible.map((session) => (
              <li key={session.id}>
                <article>
                  <h3>{session.movementName}</h3>
                  <p>
                    {formatLongDate(session.date)} · {session.plannedMinutes} min planned · {formatPracticed(session.practicedSeconds)}
                    {session.completed ? "" : " · Ended early"}
                  </p>
                  <p>{ratingSummary(session)}</p>
                </article>
              </li>
            ))}
          </ul>
          {newest.length > 6 ? (
            <button type="button" className="secondary" onClick={() => setShowAll((value) => !value)}>
              {showAll ? "Show fewer sessions" : `Show all ${newest.length} sessions`}
            </button>
          ) : null}
          <p className="hint">The CSV is for you, a caregiver, or a clinician. Delete logs from Settings if you want them gone.</p>
        </>
      )}
    </>
  );
}

function RatingsTable({ points }: { points: SessionLog[] }) {
  const rows = [...points].sort((a, b) => a.startedAt.localeCompare(b.startedAt)).slice(-14);
  const rated = rows.some(
    (session) =>
      session.sensation !== null ||
      session.confidence !== null ||
      session.fatigue !== null ||
      session.spasticity !== null,
  );
  if (!rated) return <p className="hint">Save a session with ratings to see them in the table.</p>;
  return (
    <div className="table-wrap">
    <table className="ratings-table">
      <caption>Recent ratings, oldest first</caption>
      <thead>
        <tr>
          <th scope="col">Date</th>
          <th scope="col">Movement</th>
          <th scope="col">Sensation</th>
          <th scope="col">Confidence</th>
          <th scope="col">Fatigue</th>
          <th scope="col">Stiffness</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((session) => (
          <tr key={session.id}>
            <td>{formatLongDate(session.date)}</td>
            <td>{session.movementName}</td>
            <td>{session.sensation ?? "—"}</td>
            <td>{session.confidence ?? "—"}</td>
            <td>{session.fatigue ?? "—"}</td>
            <td>{session.spasticity ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  );
}
