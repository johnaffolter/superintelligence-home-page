interface ScoreMeterProps {
  label: string;
  value: number;
  max: number;
  display?: string;
}

export function ScoreMeter({ label, value, max, display }: ScoreMeterProps) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const shown = display ?? String(Math.round(value));
  return (
    <span className="score-meter">
      <span className="score-meter-label">{label}</span>
      <span className="score-meter-track" aria-hidden="true">
        <span className="score-meter-fill" style={{ inlineSize: `${(ratio * 100).toFixed(1)}%` }} />
      </span>
      <span className="score-meter-value"><strong>{shown}</strong><span aria-hidden="true">/{max}</span><span className="sr-only"> out of {max}</span></span>
    </span>
  );
}
