import "./ballroom-effect.css";

function Butterfly({ id, pearl }: { id: string; pearl: boolean }) {
  return (
    <svg viewBox="0 0 100 84" className="ballroom-butterfly" fill="none">
      <defs>
        <linearGradient id={id + "-silk"} x1="1" y1=".9" x2=".1" y2="0">
          <stop stopColor={pearl ? "var(--fx-tone)" : "#321551"} />
          <stop offset=".38" stopColor={pearl ? "#efeaff" : "var(--fx-tone)"} />
          <stop offset=".73" stopColor={pearl ? "white" : "#e6ceff"} />
          <stop offset="1" stopColor={pearl ? "var(--fx-accent)" : "#7945c7"} />
        </linearGradient>
        <g id={id + "-wing"} strokeLinejoin="round">
          <g stroke="var(--fx-light)" strokeWidth="1.7" fill={`url(#${id}-silk)`}>
            <path d="M49 45C25 36 9 54 19 63Q19 70 26 69L22 80C33 77 46 61 49 45Z" />
            <path d="M49 49Q7 53 11 35Q2 28 5 5C27 9 45 23 49 49Z" />
          </g>
          <path
            d="M48 48Q27 35 7 8M48 48Q22 36 12 36M47 48Q35 28 16 19M47 49Q28 51 21 64M46 49 27 68M45 50 32 51"
            stroke="#502875"
            opacity=".53"
            strokeWidth="1.3"
          />
          <path
            d="M9 20Q19 25 22 33Q13 31 9 20M14 38 29 44Q17 46 14 38M30 55Q20 56 21 60Z"
            fill="white"
            opacity=".85"
          />
          <circle cx="22" cy="17" r="2" fill="white" />
          <circle cx="29" cy="22" r="1.4" fill="white" />
        </g>
      </defs>
      <g className="ballroom-wing">
        <use href={`#${id}-wing`} />
      </g>
      <g transform="translate(100 0) scale(-1 1)">
        <g className="ballroom-wing">
          <use href={`#${id}-wing`} />
        </g>
      </g>
      <path d="M50 42Q49 30 39 25M50 42Q51 30 61 25" stroke="var(--fx-light)" strokeWidth="1.7" />
      <path d="M50 34 54 43 50 62 46 43Z" fill="#922047" stroke="#ffe496" strokeWidth="2" />
    </svg>
  );
}

const lights = [
  [5, 38],
  [15, 26],
  [8, 74],
  [22, 53],
  [29, 10],
  [11, 61],
  [25, 65],
  [4, 88],
] as const;

export function BallroomEffect({ id, limited }: { id: string; limited: boolean }) {
  return (
    <div className="ballroom">
      <svg className="ballroom-jewels" viewBox="0 0 300 118" fill="none">
        <g stroke="var(--fx-accent)">
          <path d="M5-4Q110 93 232 0M132-4Q236 124 308 3" strokeWidth=".8" />
          <path
            d="M40-3Q119 89 217-2M161-5Q229 129 303 14"
            strokeDasharray=".3 6"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path d="M117 44V67M231 63V92M190 18V36" />
        </g>
        {[
          [117, 65, 1],
          [231, 93, 1.32],
          [190, 37, 0.66],
        ].map(([x, y, k]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
            <path d="M-8-8 0-4 8-8 4 0 8 8 0 4-8 8-4 0Z" stroke="#ffce70" />
            <path
              d="M0-16 3-3 13 0 3 3 0 16-3 3-13 0-3-3Z"
              fill="var(--fx-light)"
              stroke="#ffdc92"
            />
          </g>
        ))}
      </svg>
      {(limited ? lights.slice(0, 4) : lights).map(([right, top], i) => (
        <i
          key={i}
          className="ballroom-sparkle"
          style={{ right: right + "%", top: top + "%", animationDelay: -i * 0.77 + "s" }}
        />
      ))}
      <span className="ballroom-flight ballroom-flight--pearl">
        <Butterfly id={id + "-pearl"} pearl />
      </span>
      <span className="ballroom-flight ballroom-flight--violet">
        <Butterfly id={id + "-violet"} pearl={false} />
      </span>
      {!limited && (
        <span className="ballroom-flight ballroom-flight--distant">
          <Butterfly id={id + "-distant"} pearl />
        </span>
      )}
    </div>
  );
}
