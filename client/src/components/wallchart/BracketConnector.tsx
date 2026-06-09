interface Props {
  x1: number; y1: number;
  x2: number; y2: number;
  active?: boolean;
}

export default function BracketConnector({ x1, y1, x2, y2, active }: Props) {
  const midX = (x1 + x2) / 2;
  const d = `M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`;

  return (
    <g>
      <path d={d} fill="none" stroke="#1E2D45" strokeWidth="1.5" />
      {active && (
        <path
          d={d}
          fill="none"
          stroke="#C9A84C"
          strokeWidth="1.5"
          strokeDasharray="8 292"
          strokeLinecap="round"
          className="bracket-connector-animated"
        />
      )}
    </g>
  );
}
