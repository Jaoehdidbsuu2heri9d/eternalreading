/** Each drawing is centered on the origin in a 24 × 24 coordinate system. */
const crystal = "M0 -11V0M-2.7 -9L0 -6.5 2.7 -9M-3 -5.5L0 -3 3 -5.5";
const ray = "M0 -1Q-.6 -5 0 -9M1.3 -2Q3 -5 4 -6M0 -10.5v-.3";
const rotations = (path: string, count: number) =>
  Array.from({ length: count }, (_, index) => (
    <path key={index} d={path} transform={`rotate(${(index * 360) / count})`} />
  ));

export function EventMotif({ kind }: { kind: string }) {
  switch (kind) {
    case "snow":
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round">
          {rotations(crystal, 6)}
          <path d="M0 -3.5 3 -1.75V1.75L0 3.5 -3 1.75V-1.75Z" />
        </g>
      );
    case "bats":
      return (
        <g fill="currentColor" stroke="#e7a3ff" strokeWidth=".35">
          <path
            className="event-wings"
            d="M0 3Q-2 0 -1 -2 -6 -7 -12 -5Q-9 -3 -9 1Q-6 -1 -5 3Q-2 2 0 6Q2 2 5 3Q6 -1 9 1Q9 -3 12 -5Q6 -7 1 -2Z"
          />
          <path d="M-2 -5 0 -3 2 -5Q3 2 0 6Q-3 2 -2 -5" />
        </g>
      );
    case "fireworks":
      return (
        <g stroke="currentColor" fill="none" strokeWidth=".44" strokeLinecap="round">
          {rotations(ray, 12)}
          <circle r="1" fill="#fff" />
        </g>
      );
    case "lanterns":
      return (
        <>
          <path fill="currentColor" d="M-5 -8Q-10 -4 -5 7Q0 9 5 7Q10 -4 5 -8Q0 -10 -5 -8Z" />
          <path fill="#ffed9d" d="M-5 -6Q0 -8 5 -6Q6 2 3 6H-3Q-6 2 -5 -6" />
          <path fill="#fffce2" d="M0 -4Q5 2 0 6Q-5 2 0 -4" />
          <path d="M-5 -8H5M-5 7H5M0 7V11" stroke="#993e31" strokeWidth="1.4" />
        </>
      );
    case "hearts":
      return (
        <>
          <path
            fill="currentColor"
            d="M0 10C-2 7 -11 2 -11 -4A6 6 0 0 1 0 -7A6 6 0 0 1 11 -4C11 2 2 7 0 10"
          />
          <path
            d="M-8 -4Q-8 -7 -5 -7"
            fill="none"
            stroke="#fff"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity=".78"
          />
          <path d="M-4 5Q6 6 11 -5Q12 0 0 10Z" fill="#ba0e52" opacity=".4" />
        </>
      );
    case "flowers":
      return (
        <g fill="currentColor">
          {rotations("M0 1Q-8 -6 -2 -11L0 -9 2 -11Q8 -6 0 1", 5)}
          <circle fill="#ffb141" r="3.2" />
          <circle fill="#fff5c1" r="1.7" />
        </g>
      );
    case "petals":
      return (
        <>
          <path fill="currentColor" d="M-5 10Q-11 -6 3 -10L4 -6 8 -8Q10 4 -5 10" />
          <path fill="#d92c75" opacity=".32" d="M-5 10Q0 6 4 -5Q4 6 -5 10" />
        </>
      );
    case "embers":
      return (
        <>
          <path
            fill="currentColor"
            d="M0 -12 3 -5 5 -7 4 -1 9 -4 8 -1 12 0 6 4 8 6 0 5 -8 6 -6 4 -12 0 -8 -1 -9 -4 -4 -1 -5 -7 -3 -5Z"
          />
          <path d="M0 10V-6M-6 0 0 4 6 0" fill="none" stroke="#94352b" strokeWidth=".8" />
        </>
      );
    case "ribbons":
      return (
        <path
          d="M7 -11C-14 -8 16 0 -4 3S6 9 -6 11"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />
      );
    case "confetti":
      return <path d="M-5 -10Q-8 0 -2 10L6 7Q1 -2 4 -11Z" fill="currentColor" />;
    case "stars":
      return (
        <path d="M0 -12 3 -4 11 -4 5 2 7 10 0 6 -7 10 -5 2 -11 -4 -3 -4Z" fill="currentColor" />
      );
    default:
      return (
        <path
          d="M0 -12C1 -3 2 -1 10 0C2 1 1 3 0 12C-1 3 -2 1 -10 0C-2 -1 -1 -3 0 -12"
          fill="currentColor"
        />
      );
  }
}
