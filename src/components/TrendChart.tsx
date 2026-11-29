import type { TrendPoint } from "../domain/metrics";

type TrendChartProps = {
  label: string;
  points: TrendPoint[];
};

export function TrendChart({ label, points }: TrendChartProps) {
  if (points.length === 0) {
    return (
      <section className="trend">
        <h3>{label}</h3>
        <p className="hint">No {label.toLowerCase()} ratings in the recent log.</p>
      </section>
    );
  }
  const width = 320;
  const height = 84;
  const pad = 8;
  const latest = points[points.length - 1]?.value ?? 0;
  const coords = points.map((point, index) => {
    const x = points.length === 1 ? width / 2 : pad + (index * (width - pad * 2)) / (points.length - 1);
    const y = pad + ((10 - point.value) * (height - pad * 2)) / 10;
    return { ...point, x, y };
  });

  return (
    <section className="trend">
      <div className="trend-head">
        <h3>{label}</h3>
        <p>Latest {latest} of 10</p>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${label}, latest ${latest} of 10, across ${points.length} rated ${points.length === 1 ? "session" : "sessions"}.`}
      >
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={coords.map((point) => `${point.x},${point.y}`).join(" ")}
        />
        {coords.map((point) => (
          <circle key={point.id} cx={point.x} cy={point.y} r="4.5" />
        ))}
      </svg>
    </section>
  );
}
